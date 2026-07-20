# Product Context

## Why This Project Exists
A modern bus ticket booking platform that allows users to search, select seats, and book bus tickets online with real-time seat availability tracking.

## Problems It Solves
- Manual/offline ticket booking is inefficient
- No real-time seat availability visibility
- No centralized route/schedule management for operators

## How It Should Work
1. Admin sets up cities, routes, buses, and schedules with pricing
2. Users register/login, search for buses by source/destination/date
3. Real-time seat map shows available/booked seats (Redis-cached)
4. User selects seats, proceeds to payment
5. On successful payment, a ticket with QR code is generated

## User Experience Goals
- Clean, intuitive seat selection UI (visual seat map)
- Fast search results (Redis caching)
- Secure payment flow
- Printable/shareable tickets with QR codes
- Role-based dashboards (admin vs user)