from django.db import models


class City(models.Model):
    """Represents a city/location."""
    name = models.CharField(max_length=100, unique=True)
    state = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'routes_city'
        verbose_name_plural = 'Cities'
        ordering = ['name']

    def __str__(self):
        return f"{self.name}, {self.state}"


class Stop(models.Model):
    """A bus stop/terminal within a city."""
    city = models.ForeignKey(City, on_delete=models.CASCADE, related_name='stops')
    name = models.CharField(max_length=200)
    address = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'routes_stop'
        ordering = ['city', 'name']

    def __str__(self):
        return f"{self.name} ({self.city.name})"


class Route(models.Model):
    """A route from source city to destination city."""
    source_city = models.ForeignKey(City, on_delete=models.CASCADE, related_name='routes_from')
    destination_city = models.ForeignKey(City, on_delete=models.CASCADE, related_name='routes_to')
    source_stop = models.ForeignKey(Stop, on_delete=models.SET_NULL, null=True, blank=True, related_name='departures')
    destination_stop = models.ForeignKey(Stop, on_delete=models.SET_NULL, null=True, blank=True, related_name='arrivals')
    distance_km = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    estimated_duration_minutes = models.IntegerField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'routes_route'
        unique_together = ('source_city', 'destination_city', 'source_stop', 'destination_stop')
        ordering = ['source_city', 'destination_city']

    def __str__(self):
        return f"{self.source_city.name} → {self.destination_city.name}"