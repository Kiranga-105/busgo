from django.contrib import admin
from .models import Schedule


@admin.register(Schedule)
class ScheduleAdmin(admin.ModelAdmin):
    list_display = ('route', 'bus', 'departure_time', 'arrival_time', 'fare', 'available_seats', 'status', 'is_active')
    list_filter = ('status', 'is_active', 'departure_time')
    search_fields = ('route__source_city__name', 'route__destination_city__name', 'bus__bus_number')
    ordering = ('-departure_time',)
    date_hierarchy = 'departure_time'