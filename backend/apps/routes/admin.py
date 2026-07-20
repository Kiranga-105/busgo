from django.contrib import admin
from .models import City, Stop, Route


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ('name', 'state', 'is_active', 'created_at')
    list_filter = ('is_active', 'state')
    search_fields = ('name', 'state')


@admin.register(Stop)
class StopAdmin(admin.ModelAdmin):
    list_display = ('name', 'city', 'is_active')
    list_filter = ('is_active', 'city')
    search_fields = ('name', 'city__name')


@admin.register(Route)
class RouteAdmin(admin.ModelAdmin):
    list_display = ('source_city', 'destination_city', 'distance_km', 'estimated_duration_minutes', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('source_city__name', 'destination_city__name')