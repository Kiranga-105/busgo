from django.contrib import admin
from .models import Booking, BookedSeat


class BookedSeatInline(admin.TabularInline):
    model = BookedSeat
    extra = 0
    fields = ('seat_number', 'fare')
    readonly_fields = ('seat_number', 'fare')


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('booking_id', 'user', 'schedule', 'status', 'total_fare', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('booking_id', 'user__email', 'passenger_name', 'passenger_phone')
    readonly_fields = ('booking_id', 'created_at', 'updated_at', 'qr_code')
    inlines = [BookedSeatInline]
    ordering = ('-created_at',)
    date_hierarchy = 'created_at'


@admin.register(BookedSeat)
class BookedSeatAdmin(admin.ModelAdmin):
    list_display = ('booking', 'seat_number', 'fare')
    search_fields = ('booking__booking_id', 'seat_number')