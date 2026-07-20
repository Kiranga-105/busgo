from django.db import models
from apps.routes.models import Route
from apps.buses.models import Bus


class Schedule(models.Model):
    """A scheduled bus journey on a specific date."""
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    route = models.ForeignKey(Route, on_delete=models.CASCADE, related_name='schedules')
    bus = models.ForeignKey(Bus, on_delete=models.CASCADE, related_name='schedules')
    departure_time = models.DateTimeField()
    arrival_time = models.DateTimeField()
    fare = models.DecimalField(max_digits=10, decimal_places=2)
    available_seats = models.IntegerField()
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='scheduled')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'schedules_schedule'
        ordering = ['departure_time']

    def __str__(self):
        return f"{self.route} on {self.departure_time.strftime('%Y-%m-%d %H:%M')}"

    def save(self, *args, **kwargs):
        if not self.pk:
            # Initialize available seats from bus total_seats
            if not self.available_seats:
                self.available_seats = self.bus.total_seats
        super().save(*args, **kwargs)

    @property
    def is_available(self):
        return self.status == 'scheduled' and self.available_seats > 0 and self.is_active