from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db import transaction
from django.db.models import Count, Sum, Q
from django.db.models.functions import TruncDate, TruncMonth
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta

from .models import Booking, BookedSeat
from .serializers import BookingCreateSerializer, BookingSerializer
from apps.accounts.permissions import IsAdminUser, IsOwnerOrAdmin
from apps.schedules.cache import invalidate_seat_cache, get_booked_seats
from apps.schedules.models import Schedule
from apps.notifications.email import send_booking_cancellation, send_refund_confirmation


class BookingListCreateView(generics.ListCreateAPIView):
    """
    GET  - user sees own bookings; admin sees all
    POST - create a new booking (pending status)
    """
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Booking.objects.select_related(
            'schedule__route__source_city',
            'schedule__route__destination_city',
            'schedule__bus',
        ).prefetch_related('seats')
        if user.is_admin_user:
            return qs.all()
        return qs.filter(user=user)

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return BookingCreateSerializer
        return BookingSerializer

    def perform_create(self, serializer):
        serializer.save()


class BookingDetailView(generics.RetrieveAPIView):
    """Get booking details."""
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = BookingSerializer

    def get_queryset(self):
        return Booking.objects.select_related(
            'schedule__route__source_city',
            'schedule__route__destination_city',
            'schedule__bus',
        ).prefetch_related('seats')


class BookingCancelView(APIView):
    """Cancel a booking (user can cancel own, admin can cancel any)."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        booking = get_object_or_404(Booking, pk=pk)

        # Check ownership
        if not (request.user.is_admin_user or booking.user == request.user):
            return Response({'detail': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

        if booking.status not in ('pending', 'confirmed'):
            return Response({'detail': 'Booking cannot be cancelled.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            booking.status = 'cancelled'
            booking.save()

            # Restore seat count
            seat_count = booking.seats.count()
            booking.schedule.available_seats += seat_count
            booking.schedule.save(update_fields=['available_seats'])

            # Invalidate cache
            invalidate_seat_cache(booking.schedule_id)

        # Send cancellation email
        try:
            send_booking_cancellation(booking)
        except Exception:
            pass

        return Response({'detail': 'Booking cancelled successfully.', 'booking_id': str(booking.booking_id)})


class BookingRefundView(APIView):
    """
    Admin or user: request a refund for a cancelled booking.
    Admin can mark as refunded; user can request.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        booking = get_object_or_404(Booking, pk=pk)

        # Check ownership
        if not (request.user.is_admin_user or booking.user == request.user):
            return Response({'detail': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

        if booking.status != 'cancelled':
            return Response({'detail': 'Only cancelled bookings can be refunded.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            booking.status = 'refunded'
            booking.save(update_fields=['status'])

            # Update payment if exists
            try:
                payment = booking.payment
                payment.status = 'refunded'
                payment.save(update_fields=['status'])
            except Exception:
                pass

        # Send refund email
        try:
            send_refund_confirmation(booking)
        except Exception:
            pass

        return Response({
            'detail': 'Refund processed successfully.',
            'booking_id': str(booking.booking_id),
            'refund_amount': str(booking.total_fare),
        })


class AdminBookingListView(generics.ListAPIView):
    """Admin: view all bookings with filters."""
    permission_classes = [IsAdminUser]
    serializer_class = BookingSerializer

    def get_queryset(self):
        qs = Booking.objects.select_related(
            'schedule__route__source_city',
            'schedule__route__destination_city',
            'schedule__bus',
            'user',
        ).prefetch_related('seats').all()

        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)

        return qs.order_by('-created_at')


class AdminSeatOverrideView(APIView):
    """
    Admin: override seat availability for a schedule.
    Can set available_seats manually or release specific booked seats.
    """
    permission_classes = [IsAdminUser]

    def get(self, request, schedule_id):
        """Get current seat status for a schedule."""
        schedule = get_object_or_404(Schedule, pk=schedule_id)
        booked_seats = get_booked_seats(schedule_id)
        booked_bookings = Booking.objects.filter(
            schedule=schedule,
            status__in=['pending', 'confirmed']
        ).prefetch_related('seats').select_related('user')

        booked_seat_details = []
        for booking in booked_bookings:
            for seat in booking.seats.all():
                booked_seat_details.append({
                    'seat_number': seat.seat_number,
                    'booking_id': str(booking.booking_id),
                    'booking_db_id': booking.id,
                    'passenger': booking.passenger_name,
                    'status': booking.status,
                    'fare': str(seat.fare),
                })

        return Response({
            'schedule_id': schedule_id,
            'route': str(schedule.route),
            'departure_time': schedule.departure_time.isoformat() if schedule.departure_time else None,
            'total_seats': schedule.bus.total_seats,
            'available_seats': schedule.available_seats,
            'cached_booked_seats': booked_seats,
            'booked_seat_details': booked_seat_details,
        })

    def post(self, request, schedule_id):
        """Override available_seats count for a schedule."""
        schedule = get_object_or_404(Schedule, pk=schedule_id)
        new_seats = request.data.get('available_seats')

        if new_seats is None:
            return Response({'detail': 'available_seats is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            new_seats = int(new_seats)
        except (TypeError, ValueError):
            return Response({'detail': 'available_seats must be an integer.'}, status=status.HTTP_400_BAD_REQUEST)

        if new_seats < 0 or new_seats > schedule.bus.total_seats:
            return Response(
                {'detail': f'available_seats must be between 0 and {schedule.bus.total_seats}.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        schedule.available_seats = new_seats
        schedule.save(update_fields=['available_seats'])
        invalidate_seat_cache(schedule_id)

        return Response({
            'detail': 'Seat availability updated successfully.',
            'schedule_id': schedule_id,
            'available_seats': new_seats,
        })


class AdminAnalyticsView(APIView):
    """
    Admin: analytics dashboard data.
    Returns booking stats, revenue, top routes, daily trends.
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        from apps.payments.models import Payment
        from django.contrib.auth import get_user_model
        User = get_user_model()

        # Date range filter
        days = int(request.query_params.get('days', 30))
        date_from = timezone.now() - timedelta(days=days)

        # Overall stats
        total_bookings = Booking.objects.count()
        confirmed_bookings = Booking.objects.filter(status='confirmed').count()
        cancelled_bookings = Booking.objects.filter(status='cancelled').count()
        pending_bookings = Booking.objects.filter(status='pending').count()
        refunded_bookings = Booking.objects.filter(status='refunded').count()

        # Revenue
        total_revenue = Payment.objects.filter(status='success').aggregate(
            total=Sum('amount')
        )['total'] or 0

        period_revenue = Payment.objects.filter(
            status='success', created_at__gte=date_from
        ).aggregate(total=Sum('amount'))['total'] or 0

        # User stats
        total_users = User.objects.filter(role='user').count()
        new_users_period = User.objects.filter(
            role='user', created_at__gte=date_from
        ).count()

        # Daily bookings trend (last N days)
        daily_bookings = list(
            Booking.objects.filter(created_at__gte=date_from)
            .annotate(date=TruncDate('created_at'))
            .values('date')
            .annotate(count=Count('id'), revenue=Sum('total_fare'))
            .order_by('date')
        )

        # Monthly revenue trend
        monthly_revenue = list(
            Payment.objects.filter(status='success', created_at__gte=timezone.now() - timedelta(days=180))
            .annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('month')
        )

        # Top routes by booking count
        top_routes = list(
            Booking.objects.filter(status='confirmed')
            .values(
                'schedule__route__source_city__name',
                'schedule__route__destination_city__name',
            )
            .annotate(count=Count('id'), revenue=Sum('total_fare'))
            .order_by('-count')[:5]
        )

        # Payment method breakdown
        payment_methods = list(
            Payment.objects.filter(status='success')
            .values('payment_method')
            .annotate(count=Count('id'), total=Sum('amount'))
            .order_by('-count')
        )

        # Recent activity
        recent_bookings = BookingSerializer(
            Booking.objects.select_related(
                'schedule__route__source_city',
                'schedule__route__destination_city',
                'schedule__bus',
                'user',
            ).prefetch_related('seats').order_by('-created_at')[:10],
            many=True
        ).data

        return Response({
            'period_days': days,
            'overview': {
                'total_bookings': total_bookings,
                'confirmed_bookings': confirmed_bookings,
                'cancelled_bookings': cancelled_bookings,
                'pending_bookings': pending_bookings,
                'refunded_bookings': refunded_bookings,
                'total_revenue': float(total_revenue),
                'period_revenue': float(period_revenue),
                'total_users': total_users,
                'new_users_period': new_users_period,
            },
            'daily_bookings': [
                {
                    'date': str(d['date']),
                    'count': d['count'],
                    'revenue': float(d['revenue'] or 0),
                }
                for d in daily_bookings
            ],
            'monthly_revenue': [
                {
                    'month': m['month'].strftime('%Y-%m'),
                    'total': float(m['total'] or 0),
                    'count': m['count'],
                }
                for m in monthly_revenue
            ],
            'top_routes': [
                {
                    'source': r['schedule__route__source_city__name'],
                    'destination': r['schedule__route__destination_city__name'],
                    'bookings': r['count'],
                    'revenue': float(r['revenue'] or 0),
                }
                for r in top_routes
            ],
            'payment_methods': [
                {
                    'method': p['payment_method'],
                    'count': p['count'],
                    'total': float(p['total'] or 0),
                }
                for p in payment_methods
            ],
            'recent_bookings': recent_bookings,
        })


class AdminReportExportView(APIView):
    """
    Admin: export bookings as CSV.
    Query params: status, date_from, date_to, format (csv/json)
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        import csv
        from django.http import HttpResponse

        qs = Booking.objects.select_related(
            'schedule__route__source_city',
            'schedule__route__destination_city',
            'schedule__bus',
            'user',
        ).prefetch_related('seats').all()

        # Filters
        status_filter = request.query_params.get('status')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        export_format = request.query_params.get('format', 'csv')

        if status_filter:
            qs = qs.filter(status=status_filter)
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)

        qs = qs.order_by('-created_at')

        if export_format == 'json':
            data = []
            for b in qs:
                data.append({
                    'booking_id': str(b.booking_id),
                    'passenger_name': b.passenger_name,
                    'passenger_email': b.passenger_email,
                    'passenger_phone': b.passenger_phone,
                    'source': b.schedule.route.source_city.name,
                    'destination': b.schedule.route.destination_city.name,
                    'departure_time': b.schedule.departure_time.isoformat(),
                    'seats': ', '.join(b.seats.values_list('seat_number', flat=True)),
                    'total_fare': str(b.total_fare),
                    'status': b.status,
                    'booked_at': b.created_at.isoformat(),
                })
            return Response(data)

        # CSV response
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="bookings_export.csv"'

        writer = csv.writer(response)
        writer.writerow([
            'Booking ID', 'Passenger Name', 'Email', 'Phone',
            'Source', 'Destination', 'Departure', 'Seats',
            'Total Fare', 'Status', 'Booked At'
        ])

        for b in qs:
            writer.writerow([
                str(b.booking_id),
                b.passenger_name,
                b.passenger_email,
                b.passenger_phone,
                b.schedule.route.source_city.name,
                b.schedule.route.destination_city.name,
                b.schedule.departure_time.strftime('%Y-%m-%d %H:%M'),
                ', '.join(b.seats.values_list('seat_number', flat=True)),
                str(b.total_fare),
                b.status,
                b.created_at.strftime('%Y-%m-%d %H:%M'),
            ])

        return response