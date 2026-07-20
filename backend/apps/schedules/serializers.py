from rest_framework import serializers
from .models import Schedule
from apps.routes.serializers import RouteSerializer
from apps.buses.serializers import BusListSerializer
from .cache import get_booked_seats


class ScheduleSerializer(serializers.ModelSerializer):
    route_detail = RouteSerializer(source='route', read_only=True)
    bus_detail = BusListSerializer(source='bus', read_only=True)
    booked_seats = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    is_available = serializers.BooleanField(read_only=True)

    class Meta:
        model = Schedule
        fields = (
            'id', 'route', 'route_detail', 'bus', 'bus_detail',
            'departure_time', 'arrival_time', 'fare',
            'available_seats', 'status', 'status_display',
            'is_available', 'booked_seats', 'is_active',
            'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'created_at', 'updated_at')

    def get_booked_seats(self, obj):
        return get_booked_seats(obj.id)


class ScheduleListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for search results and admin list."""
    source_city = serializers.CharField(source='route.source_city.name', read_only=True)
    destination_city = serializers.CharField(source='route.destination_city.name', read_only=True)
    bus_name = serializers.CharField(source='bus.bus_name', read_only=True)
    bus_type = serializers.SerializerMethodField()
    bus_number = serializers.CharField(source='bus.bus_number', read_only=True)
    amenities = serializers.JSONField(source='bus.amenities', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    is_available = serializers.BooleanField(read_only=True)
    # Include FK IDs so admin edit form can pre-select route/bus dropdowns
    route_id = serializers.IntegerField(source='route.id', read_only=True)
    bus_id = serializers.IntegerField(source='bus.id', read_only=True)

    def get_bus_type(self, obj):
        return obj.bus.get_bus_type_display()

    class Meta:
        model = Schedule
        fields = (
            'id', 'route_id', 'bus_id',
            'source_city', 'destination_city',
            'bus_name', 'bus_type', 'bus_number', 'amenities',
            'departure_time', 'arrival_time', 'fare',
            'available_seats', 'status', 'status_display', 'is_available', 'is_active'
        )


class ScheduleCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Schedule
        fields = (
            'id', 'route', 'bus', 'departure_time', 'arrival_time',
            'fare', 'available_seats', 'status', 'is_active'
        )
        read_only_fields = ('id',)

    def validate(self, attrs):
        if attrs.get('departure_time') and attrs.get('arrival_time'):
            if attrs['departure_time'] >= attrs['arrival_time']:
                raise serializers.ValidationError('Arrival time must be after departure time.')
        return attrs