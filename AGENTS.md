# Incubyte Software Craftsperson Kata — Engineering & TDD Rules

## 1. Incremental Build Rule (No Bulk Boilerplate)
- Build strictly ONE vertical slice at a time.
- Do NOT pre-generate controllers, services, repositories, or UI pages for future slices.
- Implement ONLY the exact endpoints, data models, and rules in the specification (no payment gateways, QR codes, seat maps, or extra roles).

## 2. Mandatory TDD Cycle (Red -> Green -> Refactor when needed)
- Write failing tests BEFORE writing production code.
- Run tests inside Docker (`docker compose exec backend npm test`).
- STOP after each step and wait for confirmation so the developer can make manual atomic Git commits:
  1. **RED (`test:`):** Add failing tests for the current slice only.
  2. **GREEN (`feat:`):** Write minimal production code to pass those tests.
  3. **REFACTOR (`refactor:`):** Only when duplication or structural cleanup is genuinely needed, keeping all tests green.

## 3. Architecture & Domain Invariants
- Backend: TypeScript, Express, PostgreSQL (Prisma), Vitest + Supertest, separated into `routes/controllers`, `services`, and `repositories` (SOLID).
- Frontend: React, TypeScript, Vite, Tailwind CSS.
- Wrap seat deductions (`book`) and seat restorations (`cancel`) in PostgreSQL transactions with row locking (`FOR UPDATE`) to prevent overselling.
- Store `totalPrice` on bookings as an immutable snapshot (`ticketPrice * tickets`) at booking time.
- Enforce `event.dateTime > now` on both booking creation and booking cancellation.

## 4. Strict Git & Protected Directory Boundaries
- NEVER run `git add`, `git commit`, `git push`, `git reset`, or any Git history command. All version control is handled manually by the developer.
- NEVER create, edit, summarize, or touch anything inside `prompts/`.
