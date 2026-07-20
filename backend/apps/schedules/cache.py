"""Redis cache utilities for seat availability."""
import json
from django.core.cache import cache
from django.conf import settings


SEAT_CACHE_TTL = getattr(settings, 'SEAT_CACHE_TTL', 300)


def get_cache_key(schedule_id):
    return f"seat_availability:{schedule_id}"


def get_booked_seats(schedule_id):
    """Get list of booked seat numbers from cache or DB."""
    key = get_cache_key(schedule_id)
    cached = cache.get(key)
    if cached is not None:
        return cached

    # Cache miss - load from DB
    from apps.bookings.models import BookedSeat
    booked = list(
        BookedSeat.objects.filter(
            booking__schedule_id=schedule_id,
            booking__status__in=['pending', 'confirmed']
        ).values_list('seat_number', flat=True)
    )
    cache.set(key, booked, SEAT_CACHE_TTL)
    return booked


def invalidate_seat_cache(schedule_id):
    """Invalidate seat availability cache for a schedule."""
    key = get_cache_key(schedule_id)
    cache.delete(key)


def add_booked_seats_to_cache(schedule_id, seat_numbers):
    """Add newly booked seats to cache."""
    key = get_cache_key(schedule_id)
    cached = cache.get(key)
    if cached is not None:
        updated = list(set(cached + seat_numbers))
        cache.set(key, updated, SEAT_CACHE_TTL)
    else:
        invalidate_seat_cache(schedule_id)