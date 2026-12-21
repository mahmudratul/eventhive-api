# EventHive API

> Event & Ticket Booking Platform: a modular REST API for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

**Live API:** https://eventhive-api-olive.vercel.app
**GitHub:** https://github.com/mahmudratul/eventhive-api

---

## Overview

EventHive lets **organizers** publish and manage events and lets **attendees** browse, search and book tickets. Every booking checks seat availability, calculates the total price automatically, and updates the event's available seats inside a database transaction, so seat counts stay correct even when bookings happen at the same time.

### Features

- User signup and login with **bcrypt** password hashing and **JWT** authentication
- Role-based access control: `attendee` and `organizer`
- Organizers can create, update and delete **their own** events
- Public event listing with case-insensitive search on title and description
- Ticket booking with seat validation, automatic price calculation and row locking (`SELECT ... FOR UPDATE`)
- Booking history and cancellation with automatic seat restoration
- Seat adjustment when an event's `total_seats` changes
- Centralized error handling with a custom `AppError` class and a consistent response format
- Database-level integrity with `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints

---

## Tech Stack

| Technology | Usage |
| :--- | :--- |
| Node.js (24.x) | Runtime |
| TypeScript | Strict mode (`strict: true`) |
| Express 5 | Web framework, modular layered architecture |
| PostgreSQL (Neon) | Database, using the native `pg` Pool with raw parameterized SQL (no ORM) |
| bcrypt | Password hashing (10 salt rounds) |
| jsonwebtoken | JWT generation and verification |
| tsx / tsup | Development runner / production bundler |
| Vercel | Deployment |

---

## Architecture

Each feature module follows the layered flow **route → controller → service**:

- **Route:** maps the URL and HTTP method, and applies the auth middleware
- **Controller:** reads the request, validates input, sends the response
- **Service:** business rules and parameterized SQL queries

```text
├── README.md
├── package.json
├── tsconfig.json
├── tsup.config.ts
└── src/
    ├── app.ts                  # Express app, routes, error middleware
    ├── server.ts               # Starts the server and creates tables
    ├── config/
    │   ├── db.ts               # pg Pool + CREATE TABLE queries
    │   └── env.ts              # Environment variables
    ├── middleware/
    │   ├── auth.middleware.ts  # JWT verification + role check
    │   └── error.middleware.ts # 404 handler + centralized error handler
    ├── types/
    │   └── express.d.ts        # Adds req.user to Express Request
    ├── utils/
    │   ├── AppError.ts
    │   ├── getUser.ts
    │   ├── parseId.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/               # route, controller, service, validation
        ├── event/
        └── booking/
```

---

## Database Schema

Tables are created automatically when the server starts (`CREATE TABLE IF NOT EXISTS`).

**users**: `id`, `name`, `email` (unique), `password` (hashed), `role` (`attendee` | `organizer`, default `attendee`), `created_at`, `updated_at`

**events**: `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 to `total_seats`), `price` (≥ 0, 2 decimals), `organizer_id` → `users.id`, `created_at`, `updated_at`

**bookings**: `id`, `event_id` → `events.id` (cascade delete), `attendee_id` → `users.id`, `tickets_booked` (> 0), `total_price` (2 decimals), `status` (`confirmed` | `cancelled`, default `confirmed`), `created_at`, `updated_at`

---

## Getting Started

### Prerequisites
- Node.js 22.x or 24.x
- PostgreSQL (local) or a Neon database

### Installation

```bash
git clone https://github.com/mahmudratul/eventhive-api.git
cd eventhive-api
npm install
cp .env.example .env    # then fill in your own values
npm run dev
```

The server runs on `http://localhost:5000`, and the tables are created on startup.

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the development server with auto-reload (tsx) |
| `npm run build` | Bundle to `dist/server.js` (tsup) |
| `npm start` | Run the production build |

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

---

## Authentication

- Protected endpoints read the token from the `Authorization` header. Both formats are accepted:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- JWT payload: `{ "id": <user id>, "role": "<role>" }`
- Missing, invalid or expired token → `401`
- Valid token but wrong role or not the owner → `403`

---

## API Endpoints

Base URL: `https://eventhive-api-olive.vercel.app/api/v1`

| # | Method | Endpoint | Access |
| :-- | :-- | :-- | :-- |
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events` (optional `?search=`) | Public |
| 5 | GET | `/events/:id` | Public |
| 6 | PATCH | `/events/:id` | Event owner (organizer) |
| 7 | DELETE | `/events/:id` | Event owner (organizer) |
| 8 | POST | `/bookings` | Attendee or organizer (not their own event) |
| 9 | GET | `/bookings` | Any logged-in user (own bookings) |
| 10 | PATCH | `/bookings/:id/cancel` | Booking owner |

### 1. User Registration
`POST /api/v1/auth/signup`

`role` is optional and defaults to `attendee`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```
Errors: `400` validation failure · `409` email already registered

### 2. User Login
`POST /api/v1/auth/login`

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200 OK**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```
Errors: `400` validation failure · `401` invalid email or password

### 3. Create Event
`POST /api/v1/events` · Organizer only

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**201 Created**: returns the event, with `available_seats` equal to `total_seats` and `organizer_id` taken from the token.
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
Errors: `400` validation failure · `401` missing/invalid token · `403` not an organizer

### 4. Get All Events
`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript`

`search` does a case-insensitive partial match (`ILIKE`) on `title` and `description`. Results are ordered newest first.

**200 OK**: `"message": "Events retrieved successfully"`, with `data` as an array of events (an empty array if nothing matches).

### 5. Get Single Event
`GET /api/v1/events/:id`

**200 OK**: the event, with a nested `organizer` object.
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "...": "...",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
Errors: `400` invalid id · `404` event not found

### 6. Update Event
`PATCH /api/v1/events/:id` · Event owner only

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one is required).

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Seat adjustment:** when `total_seats` changes, `available_seats = new total_seats − confirmed tickets sold`. If the new total is lower than the tickets already sold, the request is rejected with `400`. Changing `price` does not affect existing bookings.

**200 OK**: `"message": "Event updated successfully"`, with the updated event.

Errors: `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. Delete Event
`DELETE /api/v1/events/:id` · Event owner only

Events with **confirmed** bookings cannot be deleted. Cancelled bookings are removed together with the event (cascade delete).

**200 OK**
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```
Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. Book Event Tickets
`POST /api/v1/bookings` · Attendee or organizer

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Business rules: the event must exist (`404`), organizers cannot book their own event (`403`), the event date must not have passed (`400`), and there must be enough available seats (`400`). `total_price = event.price × tickets_booked`. The seat decrement and the booking insert run in one transaction.

**201 Created**
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```
Errors: `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

### 9. Get User Bookings
`GET /api/v1/bookings` · Any logged-in user

Returns only the logged-in user's bookings, newest first.

**200 OK**
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```
Errors: `401` missing/invalid token

### 10. Cancel Booking
`PATCH /api/v1/bookings/:id/cancel` · Booking owner only

Business rules: the booking must exist (`404`) and belong to the user (`403`), must not already be cancelled (`409`), and the event must not have started (`400`). On cancel, the tickets are added back to the event's `available_seats`.

**200 OK**: `"message": "Booking cancelled successfully"`, with the booking (`"status": "cancelled"`).

Errors: `400` invalid id / event already passed · `401` · `403` belongs to another user · `404` booking not found · `409` already cancelled

---

## Response Format

**Success**
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```
The `errors` array appears on validation failures. Business-rule errors return a clear `message`. Stack traces and raw SQL errors are never exposed.

### Status Codes

| Code | Meaning |
| :-- | :-- |
| 200 | Successful GET, PATCH, DELETE |
| 201 | Resource created |
| 400 | Validation failure, invalid input, or business-rule violation |
| 401 | Missing, invalid or expired token |
| 403 | Wrong role, or not the owner of the resource |
| 404 | Resource not found |
| 409 | Duplicate email, or booking already cancelled |
| 500 | Unexpected server error |

---

## Deployment

- **Backend:** Vercel (`vercel.json` routes all requests to `dist/server.js`)
- **Database:** Neon PostgreSQL (pooled connection)

```bash
npm run build
vercel --prod
```
`DATABASE_URL`, `JWT_SECRET` and `JWT_EXPIRES_IN` are set in the Vercel project's environment variables.

---

## Technical Interview Videos

| Question | Video |
| :-- | :-- |
| SQL Injection & Parameterized Queries | https://youtu.be/V8UsMsbEhYg |
| Database Connection Pooling (`pg.Pool`) | https://youtu.be/DtUnyWsjvZ8 |