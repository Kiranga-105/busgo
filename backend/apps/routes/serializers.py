from rest_framework import serializers
from .models import City, Stop, Route


class CitySerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = ('id', 'name', 'state', 'is_active', 'created_at')
        read_only_fields = ('id', 'created_at')


class StopSerializer(serializers.ModelSerializer):
    city_name = serializers.CharField(source='city.name', read_only=True)

    class Meta:
        model = Stop
        fields = ('id', 'city', 'city_name', 'name', 'address', 'is_active', 'created_at')
        read_only_fields = ('id', 'created_at')


class RouteSerializer(serializers.ModelSerializer):
    source_city_name = serializers.CharField(source='source_city.name', read_only=True)
    destination_city_name = serializers.CharField(source='destination_city.name', read_only=True)
    source_stop_name = serializers.CharField(source='source_stop.name', read_only=True)
    destination_stop_name = serializers.CharField(source='destination_stop.name', read_only=True)

    class Meta:
        model = Route
        fields = (
            'id', 'source_city', 'source_city_name',
            'destination_city', 'destination_city_name',
            'source_stop', 'source_stop_name',
            'destination_stop', 'destination_stop_name',
            'distance_km', 'estimated_duration_minutes',
            'is_active', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'created_at', 'updated_at')