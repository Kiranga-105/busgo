from django.db import models


class Bus(models.Model):
    """Represents a bus with its properties."""
    BUS_TYPE_CHOICES = [
        ('sleeper', 'Sleeper'),
        ('semi_sleeper', 'Semi Sleeper'),
        ('ac_seater', 'AC Seater'),
        ('non_ac_seater', 'Non AC Seater'),
        ('volvo', 'Volvo AC'),
        ('luxury', 'Luxury'),
    ]

    bus_number = models.CharField(max_length=20, unique=True)
    bus_name = models.CharField(max_length=100)
    bus_type = models.CharField(max_length=20, choices=BUS_TYPE_CHOICES, default='ac_seater')
    total_seats = models.IntegerField(default=40)
    amenities = models.JSONField(default=list, blank=True,
                                 help_text='List of amenities e.g. ["WiFi","USB Charging","Blanket"]')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'buses_bus'
        verbose_name_plural = 'Buses'
        ordering = ['bus_number']

    def __str__(self):
        return f"{self.bus_number} - {self.bus_name} ({self.get_bus_type_display()})"


class SeatLayout(models.Model):
    """Defines the seat layout/map for a bus."""
    SEAT_TYPE_CHOICES = [
        ('window', 'Window'),
        ('aisle', 'Aisle'),
        ('middle', 'Middle'),
        ('upper', 'Upper Berth'),
        ('lower', 'Lower Berth'),
    ]

    bus = models.ForeignKey(Bus, on_delete=models.CASCADE, related_name='seats')
    seat_number = models.CharField(max_length=10)
    seat_type = models.CharField(max_length=10, choices=SEAT_TYPE_CHOICES, default='window')
    row = models.IntegerField()
    column = models.IntegerField()
    deck = models.IntegerField(default=1, help_text='1 for lower, 2 for upper deck')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'buses_seat_layout'
        unique_together = ('bus', 'seat_number')
        ordering = ['deck', 'row', 'column']

    def __str__(self):
        return f"{self.bus.bus_number} - Seat {self.seat_number}"