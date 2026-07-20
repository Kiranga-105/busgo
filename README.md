# 🚌 BusGo - Bus Ticket Booking System

A full-stack bus ticket booking MVP application built with Django REST Framework + React + PostgreSQL + Redis.

## Architecture

```
React Frontend (port 3000)  ──► Django DRF Backend (port 8000)
                                        │              │
                                   PostgreSQL       Redis
                                   (data)           (seat cache)
```

## Features

### User Features
- 🔐 Register/Login with JWT authentication
- 🔍 Search buses by source, destination, and date
- 💺 Visual seat map with real-time availability (Redis-cached)
- 🎟️ Multi-seat booking in a single transaction
- 💳 Payment via UPI/Card/Wallet/Net Banking (mock gateway)
- 📄 Digital ticket with QR code generation
- ❌ Booking cancellation

### Admin Features
- 📊 Dashboard with booking statistics
- 🏙️ Manage cities, stops, and routes (full CRUD)
- 🚌 Manage buses with amenities and seat configurations
- 📅 Schedule management (routes, timings, fares)
- 🎟️ View and manage all bookings
- 💰 Payment log monitoring

## Tech Stack

| Layer       | Technology                              |
|-------------|------------------------------------------|
| Backend     | Python 3.11, Django 4.2, DRF            |
| Frontend    | React 18, React Router 6                |
| Database    | PostgreSQL 15                           |
| Cache       | Redis 7                                 |
| Auth        | JWT (djangorestframework-simplejwt)     |
| QR Code     | qrcode (server-side), qrcode.react (FE) |
| Containers  | Docker + Docker Compose                 |

## Quick Start

### Prerequisites
- Docker & Docker Compose installed

### 1. Clone and configure
```bash
git clone <repo>
cd bus-booking
cp .env.example .env
# Edit .env if needed
```

### 2. Start all services
```bash
docker-compose up --build
```

### 3. Access the application
| Service      | URL                              |
|-------------|-----------------------------------|
| Frontend     | http://localhost:3000            |
| Backend API  | http://localhost:8000/api/       |
| API Docs     | http://localhost:8000/api/docs/  |
| Django Admin | http://localhost:8000/admin/     |

### 4. Create a superuser (admin)
```bash
docker exec -it bus_booking_backend python manage.py createsuperuser
```

## API Endpoints

### Authentication
| Method | Endpoint                   | Description          |
|--------|----------------------------|----------------------|
| POST   | `/api/auth/register/`      | User registration    |
| POST   | `/api/auth/login/`         | Login (get tokens)   |
| POST   | `/api/auth/logout/`        | Logout (blacklist)   |
| POST   | `/api/auth/token/refresh/` | Refresh access token |
| GET    | `/api/auth/profile/`       | Get user profile     |

### Routes & Cities
| Method | Endpoint                  | Description         | Auth  |
|--------|---------------------------|---------------------|-------|
| GET    | `/api/routes/cities/`     | List cities         | None  |
| POST   | `/api/routes/cities/`     | Create city         | Admin |
| GET    | `/api/routes/`            | List routes         | None  |
| POST   | `/api/routes/`            | Create route        | Admin |

### Buses
| Method | Endpoint          | Description       | Auth  |
|--------|-------------------|-------------------|-------|
| GET    | `/api/buses/`     | List buses        | None  |
| POST   | `/api/buses/`     | Create bus        | Admin |
| GET    | `/api/buses/{id}/`| Bus details+seats | None  |

### Schedules
| Method | Endpoint                    | Description            | Auth  |
|--------|-----------------------------|------------------------|-------|
| GET    | `/api/schedules/search/`    | Search by src/dst/date | None  |
| GET    | `/api/schedules/`           | List all schedules     | None  |
| POST   | `/api/schedules/`           | Create schedule        | Admin |
| GET    | `/api/schedules/{id}/`      | Schedule + booked seats| None  |

### Bookings
| Method | Endpoint                     | Description         | Auth  |
|--------|------------------------------|---------------------|-------|
| GET    | `/api/bookings/`             | My bookings         | User  |
| POST   | `/api/bookings/`             | Create booking      | User  |
| GET    | `/api/bookings/{id}/`        | Booking detail      | Owner |
| POST   | `/api/bookings/{id}/cancel/` | Cancel booking      | Owner |
| GET    | `/api/bookings/admin/all/`   | All bookings        | Admin |

### Payments
| Method | Endpoint              | Description          | Auth  |
|--------|-----------------------|----------------------|-------|
| POST   | `/api/payments/`      | Process payment      | User  |
| GET    | `/api/payments/{id}/` | Payment detail       | Owner |
| GET    | `/api/payments/admin/all/` | All payments   | Admin |

## Models

```
User ──────────────────────── (accounts_user)
Route ─────────────────────── (routes_route)
  ├── City (source/dest)       (routes_city)
  └── Stop                     (routes_stop)
Bus ───────────────────────── (buses_bus)
  └── SeatLayout               (buses_seat_layout)
Schedule ──────────────────── (schedules_schedule)
  ├── Route
  └── Bus
Booking ───────────────────── (bookings_booking)
  ├── User
  ├── Schedule
  └── BookedSeat               (bookings_booked_seat)
Payment ───────────────────── (payments_payment)
  └── Booking
```

## Redis Caching

Seat availability is cached in Redis with key `seat_availability:{schedule_id}`.
- Cache is populated on first request (cache-aside pattern)
- Cache is **invalidated** on payment confirmation
- Seats are **added to cache** on booking creation (pending)
- TTL: 300 seconds (configurable via `SEAT_CACHE_TTL`)

## Role-Based Access Control

| Role  | Permissions                               |
|-------|-------------------------------------------|
| Admin | Full CRUD on all resources               |
| User  | Read routes/schedules, create/view/cancel own bookings |
| Guest | View routes, cities, schedules (read-only)|

## Development (without Docker)

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Start postgres and redis locally, then:
python manage.py migrate
python manage.py create_groups
python manage.py createsuperuser
python manage.py runserver

# Frontend
cd frontend
npm install
npm start
```

## Sample Data Setup

After starting:
1. Login to Django admin at http://localhost:8000/admin/
2. Create cities (e.g., Mumbai, Pune, Bangalore)
3. Create routes between cities
4. Create buses with seat layouts
5. Create schedules linking routes + buses
6. Register as a user on the frontend and start booking!