# System Architecture — Eventix (Event Ticket Booking System)

This document describes the runtime architecture, database integrity controls, concurrency safeguards, and production hardening implemented in Eventix.

---

## 1. System Overview & Layered Modular Monolith

Eventix is structured as a **Layered Modular Monolith** with strict separation between HTTP transport, business logic, and relational data access.

```mermaid
flowchart TD
    Client["React SPA - Vite and Tailwind"] -->|HTTPS JSON and JWT| App["Express App - Helmet, CORS, Rate Limit"]
    App --> Routes["Routes and Middlewares - requireAuth, requireAdmin, validateUuidParam"]
    Routes --> Controllers["Controllers - HTTP Parsing and Status Codes"]
    Controllers --> Services["Services - Validation and Domain Rules"]
    Services --> Repositories["Repositories - Prisma and SQL FOR UPDATE"]
    Repositories --> Postgres["PostgreSQL 16"]
    App --> ErrorMW["errorMiddleware - AppError and Prisma Mapping"]
```

### Layer Responsibilities
- **Entry & App Wiring ([`backend/src/server.ts`](backend/src/server.ts), [`backend/src/app.ts`](backend/src/app.ts)):** Configures security middleware, mounts modular routers (`/api/auth`, `/api/events`, `/api`), handles unknown routes with a JSON `404` fallback, and attaches centralized error handling.
- **Middlewares (`backend/src/middlewares/`):**
  - `auth.middleware.ts`: `requireAuth` validates `Authorization: Bearer <token>` via `jsonwebtoken` and attaches `req.user`; `requireAdmin` enforces `req.user.role === 'ADMIN'` (`403` otherwise).
  - `validate-uuid.middleware.ts`: `validateUuidParam('id')` rejects malformed `:id` path parameters with `400 Invalid resource ID format` before database queries execute.
  - `error.middleware.ts`: Translates domain `AppError` subclasses, malformed JSON `SyntaxError`, and Prisma errors into uniform `{ error: string }` JSON responses.
- **Modular Domain Slices (`backend/src/modules/`):**
  - `auth/`: Registration, `bcryptjs` password hashing, credential verification, JWT signing, and `user.repository.ts`.
  - `events/`: Upcoming catalog listing, multi-criteria filtering, unique `eventCode` validation, CRUD endpoints, and `event.repository.ts`.
  - `bookings/`: Transactional ticket reservations, seat additions, personal booking history, cancellations, and `booking.repository.ts`.
- **Shared Primitives (`backend/src/shared/`):** Typed `AppError` hierarchy (`errors.ts`) and numeric DTO serializers (`serializers.ts`) converting Prisma `Decimal` values into clean JSON numbers.

Because each module cleanly isolates HTTP routes from services and Prisma queries, all 40 integration tests in `backend/tests/integration/` run deterministically via Supertest against a real PostgreSQL container (`fileParallelism: false` with table truncation between test cases).

---

## 2. Database Integrity & Concurrency Guards

### Row-Level Locking (`SELECT ... FOR UPDATE`)
Concurrent booking and cancellation requests are serialized inside `prisma.$transaction` blocks in [`backend/src/modules/bookings/booking.repository.ts`](backend/src/modules/bookings/booking.repository.ts):

- **`createBookingWithLock(userId, eventId, tickets)`:**
  1. Executes `SELECT "id", "dateTime", "ticketPrice", "seatsAvailable" FROM "Event" WHERE "id" = $1 FOR UPDATE` inside a PostgreSQL transaction.
  2. Verifies the event exists (`404`), has not started/passed (`event.dateTime > now`, otherwise `400`), and has sufficient inventory (`tickets <= event.seatsAvailable`, otherwise `400`).
  3. Computes an immutable `totalPrice` snapshot using `new Prisma.Decimal(event.ticketPrice).mul(tickets)`.
  4. Atomically decrements `seatsAvailable` and inserts the `confirmed` `Booking` row before committing.
- **`cancelBookingWithLock(bookingId, userId)`:**
  1. Locks the target `"Booking"` row with `FOR UPDATE`.
  2. Verifies existence (`404`), ownership (`booking.userId === userId`, otherwise `403`), and active status (`booking.status === 'confirmed'`, otherwise `409` to prevent double-restoration of seats).
  3. Locks the related `"Event"` row with `FOR UPDATE` and verifies `event.dateTime > now` (`400` if started/passed).
  4. Restores `booking.tickets` back to `event.seatsAvailable` and sets `booking.status = 'cancelled'`.
- **`addSeats(eventId, seats)`:** Locks the `"Event"` row with `FOR UPDATE` (`404` if missing) and increments `seatsAvailable` atomically.

### Schema Constraints, Foreign Keys & Indexes
Defined across [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma) and [`backend/src/config/db.ts`](backend/src/config/db.ts):

- **PostgreSQL `CHECK` Constraints:** Applied idempotently on startup via `ensureDatabaseConstraints()` (`prisma.$executeRawUnsafe`):
  - `chk_event_seats_non_negative`: `CHECK ("seatsAvailable" >= 0)` on `"Event"`
  - `chk_event_price_non_negative`: `CHECK ("ticketPrice" >= 0)` on `"Event"`
  - `chk_booking_tickets_positive`: `CHECK ("tickets" >= 1)` on `"Booking"`
- **Referential Integrity:** `Booking.event` enforces `onDelete: Restrict` so organizers cannot delete events that already have associated bookings (`P2003` -> `409 Conflict`).
- **B-Tree Indexes:**
  - `Event`: `@@index([dateTime])`, `@@index([category])`, `@@index([ticketPrice])` (plus `@unique` index on `eventCode`) to accelerate upcoming listing and multi-criteria search queries.
  - `Booking`: `@@index([userId])`, `@@index([eventId])` for fast attendee booking history lookups (`GET /api/bookings/me`) and relational checks.

### Immutable Pricing & Temporal Rules
- `Booking.totalPrice` (`Decimal(10, 2)`) captures `ticketPrice * tickets` at reservation time so later `PUT /api/events/:id` price edits never retroactively mutate historical bookings.
- `event.dateTime > now` is enforced at both booking creation and booking cancellation, while `GET /api/events` and `GET /api/events/search` restrict results to upcoming events.

---

## 3. API & Runtime Production Hardening

- **HTTP Security Headers & Body Limits:** [`backend/src/app.ts`](backend/src/app.ts) registers `helmet()` and `express.json({ limit: '10kb' })` to harden response headers and mitigate oversized payload attacks.
- **Cross-Origin Resource Sharing (CORS):** Configured via `isAllowedOrigin()` to permit `http://localhost:5173`, `http://127.0.0.1:5173`, comma-separated origins from `process.env.FRONTEND_URL`, and `https://*.vercel.app` origins with `credentials: true`.
- **Auth Rate Limiting:** `express-rate-limit` throttles `/api/auth` (`100` requests per `15` minutes) in production/development while bypassing Vitest runs (`skip: () => process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST)`).
- **UUID Parameter Guard:** `validateUuidParam('id')` protects all `:id` routes (`PUT`/`DELETE /api/events/:id`, `POST /api/events/:id/book`, `POST /api/events/:id/add-seats`, `POST /api/bookings/:id/cancel`) from malformed identifiers.
- **Prisma Error Translation ([`backend/src/middlewares/error.middleware.ts`](backend/src/middlewares/error.middleware.ts)):** Maps `PrismaClientKnownRequestError` codes cleanly instead of leaking `500` responses:
  - `P2002` (unique constraint race) → `409 Conflict`
  - `P2003` (foreign-key constraint on event delete) → `409 Conflict` (`"Cannot delete event with existing bookings"`)
  - `P2023` (malformed UUID parameter) → `400 Bad Request` (`"Invalid resource ID format"`)
  - `P2025` (record not found) → `404 Not Found`
- **Graceful Shutdown ([`backend/src/server.ts`](backend/src/server.ts)):** Traps `SIGTERM` and `SIGINT`, stops accepting new connections via `server.close()`, disconnects the Prisma client (`prisma.$disconnect()`), and exits cleanly.

