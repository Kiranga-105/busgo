import uuid
import qrcode
import io
from django.db import models
from django.conf import settings
from django.core.files.base import ContentFile
from apps.schedules.models import Schedule


def ticket_qr_upload_path(instance, filename):
    return f"tickets/qr/{instance.booking_id}/{filename}"


class Booking(models.Model):
    """A ticket booking made by a user."""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    ]

    booking_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='bookings')
    schedule = models.ForeignKey(Schedule, on_delete=models.CASCADE, related_name='bookings')
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')
    total_fare = models.DecimalField(max_digits=10, decimal_places=2)
    passenger_name = models.CharField(max_length=200)
    passenger_email = models.EmailField()
    passenger_phone = models.CharField(max_length=15)
    qr_code = models.ImageField(upload_to=ticket_qr_upload_path, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'bookings_booking'
        ordering = ['-created_at']

    def __str__(self):
        return f"Booking {self.booking_id} - {self.user.email} ({self.status})"

    def generate_qr_code(self):
        """Generate QR code image for this booking."""
        qr_data = {
            'booking_id': str(self.booking_id),
            'passenger': self.passenger_name,
            'route': str(self.schedule.route),
            'departure': self.schedule.departure_time.isoformat(),
            'seats': list(self.seats.values_list('seat_number', flat=True)),
            'fare': str(self.total_fare),
        }
        import json
        qr = qrcode.QRCode(version=1, box_size=10, border=4)
        qr.add_data(json.dumps(qr_data))
        qr.make(fit=True)
        img = qr.make_image(fill='black', back_color='white')
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        buffer.seek(0)
        filename = f"qr_{self.booking_id}.png"
        self.qr_code.save(filename, ContentFile(buffer.read()), save=False)


class BookedSeat(models.Model):
    """Individual seat booked within a booking."""
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name='seats')
    seat_number = models.CharField(max_length=10)
    fare = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        db_table = 'bookings_booked_seat'
        unique_together = ('booking', 'seat_number')

    def __str__(self):
        return f"Seat {self.seat_number} - Booking {self.booking.booking_id}"