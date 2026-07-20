from rest_framework import generics, filters
from rest_framework.permissions import AllowAny
from django.utils import timezone

from .models import Schedule
from .serializers import ScheduleSerializer, ScheduleListSerializer, ScheduleCreateUpdateSerializer
from apps.accounts.permissions import IsAdminUser


class ScheduleSearchView(generics.ListAPIView):
    """Search schedules by source, destination, and date."""
    serializer_class = ScheduleListSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = Schedule.objects.select_related(
            'route__source_city', 'route__destination_city', 'bus'
        ).filter(is_active=True, status='scheduled')

        source = self.request.query_params.get('source')
        destination = self.request.query_params.get('destination')
        date = self.request.query_params.get('date')

        if source:
            qs = qs.filter(route__source_city_id=source)
        if destination:
            qs = qs.filter(route__destination_city_id=destination)
        if date:
            qs = qs.filter(departure_time__date=date)
        else:
            # Default to today onwards
            qs = qs.filter(departure_time__gte=timezone.now())

        return qs.order_by('departure_time')


class ScheduleListCreateView(generics.ListCreateAPIView):
    """Admin: list all / create schedules."""

    def get_queryset(self):
        return Schedule.objects.select_related(
            'route__source_city', 'route__destination_city', 'bus'
        ).all().order_by('-created_at')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ScheduleCreateUpdateSerializer
        return ScheduleListSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


class ScheduleDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Get full schedule detail (with booked seats) or admin update/delete."""
    queryset = Schedule.objects.select_related(
        'route__source_city', 'route__destination_city',
        'route__source_stop', 'route__destination_stop', 'bus'
    ).all()

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH', 'DELETE'):
            return ScheduleCreateUpdateSerializer
        return ScheduleSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]