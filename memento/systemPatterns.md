# System Patterns

## Architecture Overview

```
React Frontend (port 3000)
        |
        | HTTP/REST (JWT)
        |
Django DRF Backend (port 8000)
        |          \
        |           Redis (seat cache, sessions)
        |
   PostgreSQL (relational data)
```

## Key Technical Decisions

### Authentication
- JWT via simplejwt (access + refresh tokens)
- Django Groups: 'Admin' and 'User' groups
- Permission classes on DRF views

### Seat Availability Caching
- Redis key: `seat_availability:{schedule_id}`
- Cache set on schedule creation/booking
- Invalidated on booking confirmation
- TTL: 300 seconds (refreshed on read)
- All seat cache logic in `apps/schedules/cache.py`

### API Design
- `/api/auth/` - registration, login, refresh, profile
- `/api/routes/` - cities, stops, routes (public list; admin CRUD)
- `/api/buses/` - bus info (admin CRUD)
- `/api/schedules/` - schedule search (public); admin management
- `/api/bookings/` - user bookings + admin overview
- `/api/payments/` - payment processing

### Pagination
- Custom class: `config/pagination.py` → `StandardResultsSetPagination`
- `page_size = 20` (default)
- `page_size_query_param = 'page_size'`
- `max_page_size = 1000`
- All admin list views pass `?page_size=1000` (or 500) for bulk data

### Datetime Handling
- `USE_TZ = True`, `TIME_ZONE = 'Asia/Kolkata'`
- All datetimes stored as UTC in PostgreSQL
- Serialized as IST-offset ISO 8601 strings (e.g. `2026-07-10T08:30:00+05:30`)
- React parses with `new Date(isoString)` — handles offset correctly
- Admin forms use `datetime-local` HTML inputs (local time)
- Helpers in `AdminSchedules.js`: `toLocalDatetimeInput()` / `localInputToUTC()` convert between local and UTC

### Payment Flow
1. POST /api/bookings/ - creates pending booking + BookedSeat records
2. POST /api/payments/ - mock gateway (95% success)
3. On success - booking.status = CONFIRMED, QR code generated, schedule.available_seats decremented
4. Ticket: unique booking_id + server-side QR image + client-side fallback via `qrcode.react`

### Frontend Resilience Patterns
- `Payment.js`: falls back to `getBooking(id)` API call if `location.state` is missing (page refresh)
- `Payment.js`: status guards prevent re-payment of confirmed/cancelled bookings
- `SeatSelection.js`: calls `getProfile()` on mount to pre-fill passenger phone from user account
- `MyBookings.js`: "Pay Now" builds and passes `schedule` object from `schedule_info` in navigation state

## Component Relationships
- Route has many Schedules
- Schedule has one Bus, one Route, date, time, fare
- Booking has one Schedule, one User, many seats
- Payment has one Booking

## Design Patterns
- Repository pattern via DRF Serializers + ViewSets
- Redis cache-aside pattern for seat availability
- Strategy pattern for payment gateways (mock/UPI/card)
- Permissions pattern: `get_permissions()` returns different classes for GET vs write operations
- Admin sidebar: exported `AdminSidebar` component from `AdminDashboard.js`, imported by all admin pages