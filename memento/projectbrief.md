# Bus Ticket Booking Web Application - Project Brief

## Project Overview
A full-stack bus ticket booking MVP application with:
- **Backend**: Python + Django REST Framework
- **Frontend**: React
- **Database**: PostgreSQL
- **Cache**: Redis
- **Auth**: Django Auth with role-based access control

## Core Requirements

### Admin Features
- Manage sources & destinations (CRUD for cities, stops, routes)
- Bus details management (bus type, capacity, timings, fares)
- View issued tickets and payment logs

### User Features
- User registration & login with role-based access (admin vs. user)
- Bus search & listing by source, destination, and date
- Seat selection with real-time availability (Redis caching)
- Booking & payment via secure gateway (UPI/cards/wallets)
- Ticket generation with booking ID and QR code

## Models
- User (extended Django Auth)
- Route
- Bus
- Schedule
- Booking
- Payment

## Deliverables
1. Django models with migrations
2. REST API endpoints for admin and user actions
3. React components: search, seat selection, booking flow, ticket display
4. RBAC: admins have full CRUD, users limited to booking actions
5. PostgreSQL + Redis integration
6. Docker Compose for all services