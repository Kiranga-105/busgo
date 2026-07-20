from django.contrib import admin
from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('payment_id', 'booking', 'amount', 'payment_method', 'status', 'transaction_id', 'created_at')
    list_filter = ('status', 'payment_method', 'created_at')
    search_fields = ('payment_id', 'booking__booking_id', 'transaction_id', 'booking__user__email')
    readonly_fields = ('payment_id', 'created_at', 'updated_at', 'gateway_response')
    ordering = ('-created_at',)
    date_hierarchy = 'created_at'