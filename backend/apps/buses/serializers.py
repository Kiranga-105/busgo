from rest_framework import serializers
from .models import Bus, SeatLayout


class SeatLayoutSerializer(serializers.ModelSerializer):
    class Meta:
        model = SeatLayout
        fields = ('id', 'seat_number', 'seat_type', 'row', 'column', 'deck', 'is_active')
        read_only_fields = ('id',)


class BusSerializer(serializers.ModelSerializer):
    seats = SeatLayoutSerializer(many=True, read_only=True)
    bus_type_display = serializers.CharField(source='get_bus_type_display', read_only=True)

    class Meta:
        model = Bus
        fields = (
            'id', 'bus_number', 'bus_name', 'bus_type', 'bus_type_display',
            'total_seats', 'amenities', 'is_active', 'seats', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'created_at', 'updated_at')


class BusListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views (no seats)."""
    bus_type_display = serializers.CharField(source='get_bus_type_display', read_only=True)

    class Meta:
        model = Bus
        fields = (
            'id', 'bus_number', 'bus_name', 'bus_type', 'bus_type_display',
            'total_seats', 'amenities', 'is_active', 'created_at'
        )
        read_only_fields = ('id', 'created_at')


class SeatLayoutCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SeatLayout
        fields = ('id', 'bus', 'seat_number', 'seat_type', 'row', 'column', 'deck', 'is_active')
        read_only_fields = ('id',)