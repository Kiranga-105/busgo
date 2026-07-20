from rest_framework import serializers
from django.db import transaction
from .models import Booking, BookedSeat
from apps.schedules.models import Schedule
from apps.schedules.cache import get_booked_seats, add_booked_seats_to_cache


class BookedSeatSerializer(serializers.ModelSerializer):
    class Meta:
        model = BookedSeat
        fields = ('id', 'seat_number', 'fare')
        read_only_fields = ('id',)


class BookingCreateSerializer(serializers.ModelSerializer):
    seat_numbers = serializers.ListField(
        child=serializers.CharField(max_length=10),
        min_length=1,
        write_only=True
    )
    seats = BookedSeatSerializer(many=True, read_only=True)
    booking_id = serializers.UUIDField(read_only=True)
    qr_code_url = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = (
            'id', 'booking_id', 'schedule', 'status', 'total_fare',
            'passenger_name', 'passenger_email', 'passenger_phone',
            'seat_numbers', 'seats', 'qr_code_url', 'created_at'
        )
        read_only_fields = ('id', 'booking_id', 'status', 'total_fare', 'created_at')

    def get_qr_code_url(self, obj):
        request = self.context.get('request')
        if obj.qr_code and request:
            return request.build_absolute_uri(obj.qr_code.url)
        return None

    def validate(self, attrs):
        schedule = attrs['schedule']
        seat_numbers = attrs['seat_numbers']

        if not schedule.is_available:
            raise serializers.ValidationError('This schedule is not available for booking.')

        if len(seat_numbers) > schedule.available_seats:
            raise serializers.ValidationError(
                f'Only {schedule.available_seats} seats available.'
            )

        # Check against Redis cache
        booked = get_booked_seats(schedule.id)
        conflicts = [s for s in seat_numbers if s in booked]
        if conflicts:
            raise serializers.ValidationError(
                f'Seats already booked: {", ".join(conflicts)}'
            )

        # Validate seat_numbers exist in bus layout (only when layout is configured)
        valid_seats = set(
            schedule.bus.seats.filter(is_active=True).values_list('seat_number', flat=True)
        )
        if valid_seats:  # Skip validation if no seat layout has been configured yet
            invalid = [s for s in seat_numbers if s not in valid_seats]
            if invalid:
                raise serializers.ValidationError(
                    f'Invalid seat numbers: {", ".join(invalid)}'
                )

        attrs['total_fare'] = schedule.fare * len(seat_numbers)
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        seat_numbers = validated_data.pop('seat_numbers')
        user = self.context['request'].user
        schedule = validated_data['schedule']

        booking = Booking.objects.create(
            user=user,
            **validated_data
        )

        # Create booked seats
        seat_objs = [
            BookedSeat(booking=booking, seat_number=sn, fare=schedule.fare)
            for sn in seat_numbers
        ]
        BookedSeat.objects.bulk_create(seat_objs)

        # Update cache
        add_booked_seats_to_cache(schedule.id, seat_numbers)

        return booking


class BookingSerializer(serializers.ModelSerializer):
    """Full booking detail with schedule info."""
    seats = BookedSeatSerializer(many=True, read_only=True)
    booking_id = serializers.UUIDField(read_only=True)
    qr_code_url = serializers.SerializerMethodField()
    schedule_info = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Booking
        fields = (
            'id', 'booking_id', 'schedule', 'schedule_info', 'status', 'status_display',
            'total_fare', 'passenger_name', 'passenger_email', 'passenger_phone',
            'seats', 'qr_code_url', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'booking_id', 'created_at', 'updated_at')

    def get_qr_code_url(self, obj):
        request = self.context.get('request')
        if obj.qr_code and request:
            return request.build_absolute_uri(obj.qr_code.url)
        return None

    def get_schedule_info(self, obj):
        s = obj.schedule
        return {
            'id': s.id,
            'source': s.route.source_city.name,
            'destination': s.route.destination_city.name,
            'departure_time': s.departure_time.isoformat() if s.departure_time else None,
            'arrival_time': s.arrival_time.isoformat() if s.arrival_time else None,
            'bus_name': s.bus.bus_name,
            'bus_number': s.bus.bus_number,
            'bus_type': s.bus.get_bus_type_display(),
            'fare': str(s.fare),
        }


class BookingCancelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = ('id', 'booking_id', 'status')
        read_only_fields = ('id', 'booking_id', 'status')