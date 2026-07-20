# Technical Context

## Technologies Used

### Backend
- Python 3.11+
- Django 4.2+
- Django REST Framework (DRF)
- djangorestframework-simplejwt (JWT auth)
- django-cors-headers
- Pillow (image generation)
- qrcode library
- psycopg2-binary (PostgreSQL adapter)
- django-redis
- drf-spectacular (API docs)

### Frontend
- React 18+
- React Router DOM v6
- Axios (HTTP client with JWT interceptors + auto-refresh on 401)
- Pure CSS (no Tailwind — all styles in `frontend/src/index.css`)
- qrcode.react (client-side QR display fallback)

### Database
- PostgreSQL 15+

### Cache
- Redis 7+

### Infrastructure
- Docker + Docker Compose (4 services: db, redis, backend :8000, frontend :3000)

## Development Setup
```
/                        # workspace root
  /backend/              # Django project
    /config/             # settings, urls, wsgi, pagination
    /apps/               # accounts, routes, buses, schedules, bookings, payments
    requirements.txt
    Dockerfile
  /frontend/             # React app (Create React App)
    /src/
      /api/              # axios.js, auth.js, schedules.js, bookings.js
      /pages/            # page components (user + admin)
      /components/       # SeatMap, etc.
    Dockerfile
  docker-compose.yml
  .env.example
  .env                   # actual env vars (not in VCS)
```

## Technical Constraints
- JWT tokens for stateless auth (stored in localStorage)
- `User` model: `email` as `USERNAME_FIELD`; `REQUIRED_FIELDS = ['username', 'first_name', 'last_name']`
- Redis for seat availability caching (TTL 300s, invalidated on payment confirm)
- CORS configured for frontend-backend communication
- Role-based: `role='admin'` field + 'Admin' Django group = full CRUD; `role='user'` = booking only
- `USE_TZ = True`, `TIME_ZONE = 'Asia/Kolkata'` — UTC in DB, IST-offset ISO 8601 in API responses
- Custom pagination: `config/pagination.py` → `StandardResultsSetPagination` (page_size_query_param='page_size', max=1000)
- CSS: all custom styles in `frontend/src/index.css` (no component-level CSS files, no Tailwind)

## Key API Modules (Frontend)
- `frontend/src/api/axios.js` — Axios instance + JWT Bearer interceptor + 401 auto-refresh
- `frontend/src/api/auth.js` — `login()`, `register()`, `logout()`, `refreshToken()`, `getProfile()`
- `frontend/src/api/schedules.js` — `searchSchedules()`, `getAllSchedules(params)`, city/route functions
- `frontend/src/api/bookings.js` — `createBooking()`, `createPayment()`, `getBooking(id)`, `cancelBooking()`, admin functions

## Dependencies
See `backend/requirements.txt` and `frontend/package.json`