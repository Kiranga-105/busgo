from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db import transaction
from django.shortcuts import get_object_or_404

from .models import Payment
from .serializers import PaymentCreateSerializer, PaymentSerializer
from .gateway import process_payment
from apps.bookings.models import Booking
from apps.accounts.permissions import IsAdminUser
from apps.schedules.cache import invalidate_seat_cache
from apps.notifications.email import send_booking_confirmation


class InitiatePaymentView(APIView):
    """
    POST /api/payments/
    Initiate payment for a pending booking.
    Calls mock gateway and confirms booking on success.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PaymentCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        booking = serializer.validated_data['booking']
        payment_method = serializer.validated_data['payment_method']
        payment_details = request.data.get('payment_details', {})

        with transaction.atomic():
            # Create pending payment record
            payment = Payment.objects.create(
                booking=booking,
                amount=booking.total_fare,
                payment_method=payment_method,
                status='pending',
            )

            # Call gateway
            result = process_payment(booking.total_fare, payment_method, payment_details)
            payment.status = result['status']
            payment.transaction_id = result['transaction_id']
            payment.gateway_response = result['gateway_response']
            payment.save()

            if result['status'] == 'success':
                # Confirm booking
                booking.status = 'confirmed'

                # Update available seats
                seat_count = booking.seats.count()
                booking.schedule.available_seats = max(
                    0, booking.schedule.available_seats - seat_count
                )
                booking.schedule.save(update_fields=['available_seats'])

                # Generate QR code
                booking.generate_qr_code()
                booking.save()

                # Invalidate seat cache
                invalidate_seat_cache(booking.schedule_id)

                # Send confirmation email
                try:
                    send_booking_confirmation(booking)
                except Exception:
                    pass

                return Response({
                    'status': 'success',
                    'payment': PaymentSerializer(payment, context={'request': request}).data,
                    'booking_id': str(booking.booking_id),
                    'message': 'Payment successful! Your ticket has been confirmed.',
                }, status=status.HTTP_200_OK)
            else:
                return Response({
                    'status': 'failed',
                    'payment': PaymentSerializer(payment, context={'request': request}).data,
                    'message': 'Payment failed. Please try again.',
                }, status=status.HTTP_402_PAYMENT_REQUIRED)


class PaymentDetailView(generics.RetrieveAPIView):
    """Get payment details for a booking."""
    permission_classes = [IsAuthenticated]
    serializer_class = PaymentSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Payment.objects.select_related('booking__user')
        if user.is_admin_user:
            return qs.all()
        return qs.filter(booking__user=user)


class AdminPaymentListView(generics.ListAPIView):
    """Admin: list all payments with filters."""
    permission_classes = [IsAdminUser]
    serializer_class = PaymentSerializer

    def get_queryset(self):
        qs = Payment.objects.select_related('booking__user').all()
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