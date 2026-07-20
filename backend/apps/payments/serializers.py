from rest_framework import serializers
from .models import Payment


class PaymentCreateSerializer(serializers.ModelSerializer):
    """Initiate a payment for a booking."""
    payment_details = serializers.JSONField(required=False, default=dict, write_only=True)

    class Meta:
        model = Payment
        fields = ('id', 'booking', 'payment_method', 'payment_details')
        read_only_fields = ('id',)

    def validate_booking(self, booking):
        user = self.context['request'].user
        if not user.is_admin_user and booking.user != user:
            raise serializers.ValidationError('You do not own this booking.')
        if booking.status == 'confirmed':
            raise serializers.ValidationError('This booking is already paid.')
        if booking.status in ('cancelled', 'refunded'):
            raise serializers.ValidationError('Cannot pay for a cancelled/refunded booking.')
        # Ensure no existing successful payment
        if hasattr(booking, 'payment') and booking.payment.status == 'success':
            raise serializers.ValidationError('Payment already processed for this booking.')
        return booking

    def create(self, validated_data):
        validated_data.pop('payment_details', None)
        return Payment.objects.create(**validated_data)


class PaymentSerializer(serializers.ModelSerializer):
    """Full payment detail."""
    payment_id = serializers.UUIDField(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)
    booking_id = serializers.UUIDField(source='booking.booking_id', read_only=True)

    class Meta:
        model = Payment
        fields = (
            'id', 'payment_id', 'booking', 'booking_id',
            'amount', 'payment_method', 'payment_method_display',
            'status', 'status_display', 'transaction_id',
            'gateway_response', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'payment_id', 'created_at', 'updated_at')