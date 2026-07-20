from rest_framework import generics, filters
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import City, Stop, Route
from .serializers import CitySerializer, StopSerializer, RouteSerializer
from apps.accounts.permissions import IsAdminUser


# ── City Views ─────────────────────────────────────────────────────────────

class CityListCreateView(generics.ListCreateAPIView):
    serializer_class = CitySerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'state']

    def get_queryset(self):
        qs = City.objects.all()
        if not (self.request.user.is_authenticated and self.request.user.is_admin_user):
            qs = qs.filter(is_active=True)
        return qs

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


class CityDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CitySerializer
    queryset = City.objects.all()

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


# ── Stop Views ─────────────────────────────────────────────────────────────

class StopListCreateView(generics.ListCreateAPIView):
    serializer_class = StopSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'city__name']

    def get_queryset(self):
        qs = Stop.objects.select_related('city').all()
        city_id = self.request.query_params.get('city')
        if city_id:
            qs = qs.filter(city_id=city_id)
        if not (self.request.user.is_authenticated and self.request.user.is_admin_user):
            qs = qs.filter(is_active=True)
        return qs

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


class StopDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = StopSerializer
    queryset = Stop.objects.select_related('city').all()

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


# ── Route Views ────────────────────────────────────────────────────────────

class RouteListCreateView(generics.ListCreateAPIView):
    serializer_class = RouteSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['source_city__name', 'destination_city__name']

    def get_queryset(self):
        qs = Route.objects.select_related(
            'source_city', 'destination_city', 'source_stop', 'destination_stop'
        ).all()
        source = self.request.query_params.get('source')
        destination = self.request.query_params.get('destination')
        if source:
            qs = qs.filter(source_city_id=source)
        if destination:
            qs = qs.filter(destination_city_id=destination)
        if not (self.request.user.is_authenticated and self.request.user.is_admin_user):
            qs = qs.filter(is_active=True)
        return qs

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]


class RouteDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = RouteSerializer
    queryset = Route.objects.select_related(
        'source_city', 'destination_city', 'source_stop', 'destination_stop'
    ).all()

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUser()]