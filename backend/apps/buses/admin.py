from django.contrib import admin
from .models import Bus, SeatLayout


class SeatLayoutInline(admin.TabularInline):
    model = SeatLayout
    extra = 0
    fields = ('seat_number', 'seat_type', 'row', 'column', 'deck', 'is_active')


@admin.register(Bus)
class BusAdmin(admin.ModelAdmin):
    list_display = ('bus_number', 'bus_name', 'bus_type', 'total_seats', 'is_active')
    list_filter = ('bus_type', 'is_active')
    search_fields = ('bus_number', 'bus_name')
    inlines = [SeatLayoutInline]


@admin.register(SeatLayout)
class SeatLayoutAdmin(admin.ModelAdmin):
    list_display = ('bus', 'seat_number', 'seat_type', 'row', 'column', 'deck', 'is_active')
    list_filter = ('bus', 'seat_type', 'deck')
    search_fields = ('bus__bus_number', 'seat_number')