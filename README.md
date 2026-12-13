# Eventix — Event Ticket Booking System

**Submission for the Incubyte Software Craftsperson Apprenticeship Assessment (TDD Kata)** — A full-stack Event Ticket Booking System I designed, built using strict Test-Driven Development (Red-Green-Refactor), and deployed end-to-end across PostgreSQL, Node.js/Express, React, Docker, and GitHub Actions.

[![Live Walkthrough (YouTube)](https://img.shields.io/badge/Live_Walkthrough-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/O4A2yE_wQs8)
[![Live Web App (Vercel)](https://img.shields.io/badge/Live_Web_App-Vercel-7B39FC?style=for-the-badge&logo=vercel&logoColor=white)](https://event-tickets-booking-system.vercel.app)
[![Live API Health Check (Render)](https://img.shields.io/badge/API_Health_Check-Render-10B981?style=for-the-badge&logo=render&logoColor=white)](https://eventix-api-7ccx.onrender.com/api/health)
[![System Architecture](https://img.shields.io/badge/Architecture-Deep_Dive-3B82F6?style=for-the-badge&logo=readthedocs&logoColor=white)](./ARCHITECTURE.md)

- **Live Walkthrough video (YouTube):** [https://youtu.be/O4A2yE_wQs8](https://youtu.be/O4A2yE_wQs8)
- **Live Web App (Vercel):** [https://event-tickets-booking-system.vercel.app](https://event-tickets-booking-system.vercel.app)
- **Live API Health Check (Render):** [https://eventix-api-7ccx.onrender.com/api/health](https://eventix-api-7ccx.onrender.com/api/health)
- **System Architecture & Hardening Deep Dive:** [ARCHITECTURE.md](./ARCHITECTURE.md)

---

### Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Organizer (`ADMIN`)** | `organizer@eventix.dev` | `Admin@1234` |
| **Attendee (`USER`)** | `attendee@eventix.dev` | `User@1234` |

---

### Table of Contents
- [Product Workflows & Engineering Ownership](#product-workflows--engineering-ownership)
- [Application Screenshots](#application-screenshots)
- [Tech Stack](#tech-stack)
- [Local Setup](#local-setup)
- [REST API Reference](#rest-api-reference)
- [Automated Test Suite & Test Report](#automated-test-suite--test-report)
- [My AI Usage](#my-ai-usage)

---

## Product Workflows & Engineering Ownership

### User Roles & Workflows
- **Attendees (`USER`):** Sign up or log in, browse upcoming events (`dateTime > now`) sorted chronologically, filter by `name`, `venue`, `category`, date range, and price range, book whole-integer tickets, view interactive digital passes, and cancel `confirmed` bookings before showtime.
- **Organizers (`ADMIN`):** Create, edit, and delete unbooked events, enforce unique `eventCode` values, and increase available seat inventory (`POST /api/events/:id/add-seats`).

### What I Built & Why
- **Layered Modular Monolith for Vertical-Slice TDD:** I separated HTTP routing/controllers, domain services, and Prisma repositories (`routes/controllers → services → repositories`) so each feature slice could be tested cleanly end-to-end against a real PostgreSQL container without premature microservice complexity.
- **Concurrency Safety Under Simultaneous Bookings:** I wrapped ticket reservations and cancellations inside `prisma.$transaction` blocks using PostgreSQL `SELECT ... FOR UPDATE` row-level locks, backed by database `CHECK` constraints (`"seatsAvailable" >= 0`, `"tickets" >= 1`), so concurrent buyers never oversell seats.
- **Immutable Checkout Pricing Snapshots:** I chose to persist `totalPrice = ticketPrice * tickets` on each `Booking` row at reservation time so later ticket price updates by an organizer never retroactively alter an attendee's confirmed pass.
- **Deletion Protection Over Silent Cascades:** I configured `Booking.event` with `onDelete: Restrict` (translated to `409 Conflict` by centralized error middleware) so organizers cannot accidentally wipe active customer bookings when managing events.

For deeper database constraint, rate-limiting, UUID validation, and graceful shutdown details, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Application Screenshots

### 1. Landing Hero & Floating Notched Navbar
![Landing Hero and Floating Notched Navbar](docs/screenshots/01-landing.png)
*Dark glassmorphic landing hero with floating notched navbar and direct Attendee / Organizer entry points.*

### 2. Split-Screen Authentication & Role Selection
![Split-Screen Authentication Page](docs/screenshots/02-auth.png)
*Split-screen Sign In / Create Account interface with inline validation, password toggle, and Attendee / Organizer role cards.*

### 3. Upcoming Events Dashboard & Multi-Criteria Search
![Upcoming Events Dashboard](docs/screenshots/03-events-dashboard.png)
*Upcoming events grid with multi-criteria search filters, custom calendar date pickers, INR (`₹`) pricing, and `"Sold Out"` states.*

### 4. Ticket Quantity Modal & Booking Confirmation
![Ticket Quantity Booking Modal](docs/screenshots/04-booking-modal.png)
*Whole-integer ticket selector validating live available seats and displaying real-time total checkout price.*

### 5. My Bookings & Interactive Perforated Digital Pass
![My Bookings and Virtual Ticket Pass](docs/screenshots/05-my-bookings-ticket.png)
*Attendee booking history with status badges, self-service cancellation, and tearable cream cardstock digital pass.*

### 6. Organizer Admin Panel
![Organizer Admin Panel](docs/screenshots/06-admin-panel.png)
*Admin-only console for event creation, inline seat additions, editing, and foreign-key-safe event deletion.*

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | TypeScript, Node.js 22, Express 5, Prisma ORM, `bcryptjs`, `jsonwebtoken`, `helmet`, `express-rate-limit`, `cors` |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react`, `motion` |
| **Database** | PostgreSQL 16 (`CHECK` constraints, B-tree indexes, `FOR UPDATE` row locking) |
| **Testing** | Vitest 3, Supertest 7 |
| **CI/CD & Hosting** | GitHub Actions, Docker & Docker Compose, Supabase, Render, Vercel |

---

## Local Setup

### Option 1: Docker Compose (Recommended)

```bash
docker compose up -d --build
docker compose exec backend npx prisma db push
docker compose exec backend npx prisma db seed
```

- **Frontend:** `http://localhost:5173`
- **Backend Health Check:** `http://localhost:4000/api/health`

<details>
<summary>Option 2: Manual Local Setup (Without Docker)</summary>

**Prerequisites:** Node.js 22+ and PostgreSQL 16 running locally.

1. **Backend (`backend/`):**
   ```bash
   cd backend
   npm install
   export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/event_booking?schema=public"
   export JWT_SECRET="local_dev_jwt_secret_change_in_prod"
   export PORT=4000
   npx prisma db push && npx prisma generate && npx prisma db seed
   npm run dev
   ```
2. **Frontend (`frontend/`):**
   ```bash
   cd frontend
   npm install
   export VITE_API_URL="http://localhost:4000/api"
   npm run dev
   ```

</details>

---

## REST API Reference

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Verify API and PostgreSQL health (`200`, `503`) |
| `POST` | `/api/auth/register` | Public | Register `USER` (default) or `ADMIN` account (`201`, `400`, `409`) |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and issue JWT (`200`, `400`, `401`) |
| `GET` | `/api/events` | Authenticated | List upcoming events (`dateTime > now`) sorted ascending (`200`, `401`) |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice` (`200`, `400`, `401`) |
| `POST` | `/api/events` | `ADMIN` | Create event with unique `eventCode` (`201`, `400`, `401`, `403`, `409`) |
| `PUT` | `/api/events/:id` | `ADMIN` | Update event fields and validate `eventCode` uniqueness (`200`, `400`, `401`, `403`, `404`, `409`) |
| `DELETE` | `/api/events/:id` | `ADMIN` | Delete event without bookings (`204`, `400`, `401`, `403`, `404`, `409`) |
| `POST` | `/api/events/:id/book` | Authenticated | Book whole-number tickets under `FOR UPDATE` lock (`201`, `400`, `401`, `404`) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Increment `seatsAvailable` by whole positive integer (`200`, `400`, `401`, `403`, `404`) |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings with event details (`200`, `401`) |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel owner's `confirmed` booking before `event.dateTime` (`200`, `400`, `401`, `403`, `404`, `409`) |

---

## Automated Test Suite & Test Report

I built the entire backend incrementally in strict **Red → Green → Refactor** vertical slices:
- **Slice 0 (Health Check):** Verified Dockerized PostgreSQL connectivity before adding domain tables.
- **Slice 1 (Auth & Middlewares):** Tested registration, login, `bcryptjs` hashing, JWT validation (`requireAuth`), and role enforcement (`requireAdmin`).
- **Slice 2 (Events CRUD & Search):** Tested admin-only mutations, `eventCode` uniqueness, chronological upcoming filtering, and combined search filters.
- **Slice 3 (Bookings & Concurrency):** Tested transactional ticket reservations, `Promise.all` concurrent booking oversell protection, immutable `totalPrice` snapshots, seat additions, and pre-event cancellations.
- **Hardening Refactor:** Added regression tests for malformed UUID `400` responses and `409` foreign-key protection when deleting events with active bookings.

### Verbatim Vitest Output (`docker compose exec -T backend npm test`)

```text
> backend@1.0.0 test
> vitest run


 RUN  v3.2.7 /app

 ✓ tests/integration/bookings.test.ts (12 tests) 2751ms
 ✓ tests/integration/events.test.ts (17 tests) 2627ms
 ✓ tests/integration/auth.test.ts (10 tests) 810ms
 ✓ tests/integration/health.test.ts (1 test) 32ms

 Test Files  4 passed (4)
      Tests  40 passed (40)
   Start at  13:26:25
   Duration  7.29s (transform 135ms, setup 0ms, collect 590ms, tests 6.22s, environment 0ms, prepare 148ms)
```

---

## My AI Usage

### Tools Used
- **Google Antigravity**
- **Google Gemini**

### How I Used Them
I leveraged **Google Gemini** for initial architectural planning, schema modeling, and edge-case brainstorming (such as concurrency race scenarios, Prisma error code mapping, and date-range boundary handling). I then directed **Google Antigravity** through strict vertical-slice TDD iterations—generating failing integration tests first (`RED`), writing minimal layered production modules to pass them (`GREEN`), verifying builds and tests inside Docker, and integrating the React + Tailwind v4 UI components (`glass-video-hero`, `navbar-section-2`, `calendar`, `card-24`, and `ticket-card`).

### My Reflection
Using AI substantially accelerated repetitive test scaffolding, TypeScript DTO definitions, and UI styling, letting me invest more energy into system design and end-to-end verification. At the same time, I retained full engineering ownership at every checkpoint—enforcing manual atomic `test:` → `feat:` → `refactor:` Git commits per TDD phase, catching dependency compatibility issues (`prisma@6` vs `prisma@7`, `vitest@3` vs `vitest@4` on Alpine), validating real PostgreSQL concurrency and `CHECK` constraints, and rewriting frontend copy so customer-facing screens stay clear and free of database jargon.
