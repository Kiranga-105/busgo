from rest_framework import generics, filters
from rest_framework.permissions import AllowAny

from .models import Bus, SeatLayout
from .serializers import BusSerializer, BusListSerializer, SeatLayoutSerializer, SeatLayoutCreateSerializer
from apps.accounts.permissions import IsAdminUser


class BusListCreateView(generics.ListCreateAPIView):
    filter_backends = [filters.SearchFilter]
    search_fields = ['bus_number', 'bus_name', 'bus_type']

    def get_queryset(self):
        qs = Bus.objects.all()
        if not (self.request.user.is_authenticated and self.request.user.is_admin_user):
            qs = qs.filter(is_active=True)
        return qs

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return BusSerializer
        return BusListSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


class BusDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = BusSerializer
    queryset = Bus.objects.prefetch_related('seats').all()

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


class SeatLayoutListCreateView(generics.ListCreateAPIView):
    """Manage seat layouts for a bus."""

    def get_queryset(self):
        bus_id = self.kwargs.get('bus_id')
        return SeatLayout.objects.filter(bus_id=bus_id).order_by('deck', 'row', 'column')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return SeatLayoutCreateSerializer
        return SeatLayoutSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


class SeatLayoutDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SeatLayoutCreateSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        bus_id = self.kwargs.get('bus_id')
        return SeatLayout.objects.filter(bus_id=bus_id)