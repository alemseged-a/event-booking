# Gate & Stub — Event Booking System

A capstone web application for **Web Programming II**: a full-stack event booking
platform where visitors browse events, registered users reserve seats and manage
their bookings, and admins manage the event catalog end to end.

> Built to satisfy the final project brief: Node.js + Express REST API, a
> vanilla-JS frontend consuming that API, JWT-based auth with hashing and
> role-based authorization, an MVC-structured codebase, a relational
> database with DDL/schema, and meaningful, incremental Git history.

---

## 1. Project description

**Problem domain:** event booking / ticketing. Admins publish events (with a
venue, category, price, and seat capacity); users browse, filter, and book
seats; seat availability is tracked transactionally so an event can never be
oversold. Every booking gets a unique reference, and users can cancel their
own bookings (which releases the seats back to the event).

**Roles:**
- **User** — register/login, browse & search events, book seats, view/cancel own bookings.
- **Admin** — everything a user can do, plus create/edit/cancel events, manage categories & venues, and view all bookings across all users.

## 2. Technology stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Backend framework | Express.js |
| Database | PostgreSQL (relational) via `pg`, raw SQL (no ORM) |
| Auth | JWT (access + refresh tokens, refresh-token rotation) |
| Password storage | `bcryptjs` hashing (12 salt rounds) |
| Authorization | Role-based middleware (`user` / `admin`) |
| Validation | `express-validator` |
| Logging | `winston` (file + console) + `morgan` (HTTP request logs) |
| Security extras | `helmet`, `cors`, `express-rate-limit` |
| Frontend | Vanilla HTML/CSS/JavaScript (no framework, no EJS) — consumes the REST API via `fetch` |

Architecture follows **MVC**:
- **Models** (`server/src/models`) — all SQL/data access.
- **Views / Client** (`client/`) — a standalone static frontend, decoupled from the server, talking only to the JSON API.
- **Controllers** (`server/src/controllers`) — request handling / business logic, kept thin and delegating to models.
- Routing, middleware (auth, roles, validation, rate limiting, errors) and utilities are each in their own layer under `server/src/`.

## 3. Project structure

```
event-booking-system/
├── server/
│   ├── src/
│   │   ├── app.js               # Express app, middleware, route mounting
│   │   ├── server.js             # Entry point
│   │   ├── config/db.js          # PostgreSQL pool + promisified helpers + transaction()
│   │   ├── db/
│   │   │   ├── schema.sql        # DDL — full relational schema
│   │   │   ├── init.js           # Applies schema.sql
│   │   │   └── seed.js           # Seeds an admin account + demo data
│   │   ├── models/                # userModel, eventModel, bookingModel, refreshTokenModel, categoryModel, venueModel
│   │   ├── controllers/          # authController, eventController, bookingController, catalogController, userController
│   │   ├── routes/                # authRoutes, eventRoutes, bookingRoutes, catalogRoutes, userRoutes
│   │   ├── middleware/            # authMiddleware (JWT), roleMiddleware (RBAC), rateLimiter, errorMiddleware, validateMiddleware
│   │   ├── validators/            # express-validator rule sets per resource
│   │   └── utils/                 # jwt.js, hash.js, logger.js
│   ├── database/                  # schema.sql copy (kept for reference)
│   ├── logs/                      # winston log output (git-ignored)
│   ├── .env.example
│   └── package.json
├── client/
│   ├── index.html
│   ├── css/style.css
│   └── js/api.js, auth.js, events.js, bookings.js, admin.js, app.js
├── docs/ER-DIAGRAM.md             # Entity–Relationship diagram (Mermaid)
└── README.md
```

## 4. Database — DDL & schema

The full DDL lives at [`server/src/db/schema.sql`](server/src/db/schema.sql)
(also copied to [`server/database/schema.sql`](server/database/schema.sql)).
It defines: `users`, `refresh_tokens`, `categories`, `venues`, `events`,
`bookings`, with primary/foreign keys, `UNIQUE`/`CHECK` constraints (e.g. an
event's `seats_booked` can never exceed `total_seats`), and indexes on the
columns queried most often.

An Entity–Relationship diagram is in [`docs/ER-DIAGRAM.md`](docs/ER-DIAGRAM.md).

## 5. Setup & run instructions

### Prerequisites
- Node.js 18+
- npm
- PostgreSQL 13+ (running locally, or a connection string to a hosted instance)

### Steps

```bash
# 1. Install backend dependencies
cd server
npm install

# 2. Create a PostgreSQL database (skip if it already exists)
createdb event_booking
# or, from the psql prompt: CREATE DATABASE event_booking;

# 3. Configure environment variables
cp .env.example .env
# then open .env and:
#  - set DATABASE_URL (or the PGHOST/PGUSER/PGPASSWORD/PGDATABASE vars) to point at your database
#  - set real values for JWT_ACCESS_SECRET / JWT_REFRESH_SECRET
#    (generate one with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")

# 4. Create the schema and seed demo data (admin account + sample events)
npm run db:init
npm run db:seed

# 5. Start the server
npm start          # production
# or
npm run dev         # nodemon, auto-restart on changes
```

The server listens on `http://localhost:4000` by default (configurable via
`PORT` in `.env`) and **also serves the frontend** as static files, so once
the server is running you can just open:

```
http://localhost:4000
```

There is nothing else to start — `client/` is plain HTML/CSS/JS served
statically by Express; it is not templated/rendered server-side (no EJS),
it only talks to the API via `fetch`. If you'd rather serve the client
separately (e.g. via VS Code Live Server on a different port), set
`CLIENT_ORIGIN` in `.env` to that origin so CORS allows it.

### Demo login

After seeding, an admin account is available:

- **Email:** `admin@example.com`
- **Password:** `Admin123!`

(Change `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `.env` before seeding
to use different credentials.) Regular accounts can be created via the
"Get a ticket account" button in the app.

### Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | Port the API/server listens on |
| `CLIENT_ORIGIN` | Allowed CORS origin if the client is served separately |
| `DATABASE_URL` | Full PostgreSQL connection string (takes precedence if set) |
| `PGHOST` / `PGPORT` / `PGUSER` / `PGPASSWORD` / `PGDATABASE` | Discrete PostgreSQL connection settings, used if `DATABASE_URL` is not set |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Secrets used to sign JWTs — **must** be changed from the example values |
| `JWT_ACCESS_EXPIRES` / `JWT_REFRESH_EXPIRES` | Token lifetimes (e.g. `15m`, `7d`) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Credentials created by `npm run db:seed` |

## 6. API overview

All endpoints are prefixed with `/api`. Protected routes require
`Authorization: Bearer <accessToken>`; admin-only routes additionally
require the `admin` role.

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a `user` account |
| POST | `/auth/login` | Public | Get an access + refresh token pair |
| POST | `/auth/refresh` | Public (valid refresh token) | Rotate to a new token pair |
| POST | `/auth/logout` | Public | Revoke a refresh token |
| GET | `/auth/me` | Authenticated | Current user profile |
| GET | `/events` | Public | List/search/filter published events |
| GET | `/events/:id` | Public | Event details |
| POST | `/events` | Admin | Create an event |
| PUT | `/events/:id` | Admin | Update an event |
| DELETE | `/events/:id` | Admin | Cancel (soft-delete) an event |
| POST | `/bookings` | Authenticated | Book seats for an event |
| GET | `/bookings/me` | Authenticated | My bookings |
| GET | `/bookings` | Admin | All bookings |
| DELETE | `/bookings/:id` | Owner or Admin | Cancel a booking |
| GET/POST | `/categories`, `/venues` | Public read / Admin write | Catalog data used by event forms |

## 7. Security & "beyond the course" features

Required concepts:
- **Authentication** — JWT-based login/register.
- **Authorization** — role-based middleware (`requireRole('admin')`) guarding admin routes.
- **JWT** — short-lived access tokens + longer-lived, DB-persisted, rotating refresh tokens.
- **Hashing** — `bcryptjs`, 12 salt rounds, passwords never stored or logged in plain text.
- **Logging** — `winston` (structured file logs: `server/logs/combined.log`, `error.log`) + `morgan` HTTP access logs.

Extras beyond the course material:
- **Refresh token rotation & revocation** (persisted in `refresh_tokens`, deleted/rotated on refresh and logout).
- **Server-side input validation** on every write endpoint (`express-validator`).
- **Rate limiting** on auth endpoints to slow down brute-force attempts, plus a general API limiter (`express-rate-limit`).
- **Security headers** via `helmet`.
- **Transactional booking logic** (`BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`) so seat counts can never race or oversell.
- **Centralized error handling** with consistent JSON error shapes and a custom `ApiError`/`asyncHandler`.
- **Soft-deletes** for events (cancelled, not destroyed) so historical bookings stay meaningful.

## 8. Frontend

The client (`client/`) is a small vanilla-JS single-page app:
- `js/api.js` — fetch wrapper that attaches the JWT and transparently refreshes it on a 401.
- `js/auth.js`, `js/events.js`, `js/bookings.js`, `js/admin.js` — one module per resource.
- `js/app.js` — hash-based router (`#/`, `#/my-bookings`, `#/admin`) and DOM rendering/event wiring.

No framework and no EJS templating are used — it's a genuinely separate
client that only talks to the API over HTTP, per the project's requirement
that the submission not be an EJS-only server-rendered app.

## 9. Extra features you can implement beyond this baseline

This submission is intentionally left with a couple of natural extension
points if you want to push further for extra credit: file uploads for event
cover images, email notifications on booking, pagination on the events list,
and automated tests (e.g. `supertest` + `jest`) are all reasonable next
steps that fit cleanly into the existing MVC structure.

## 10. Git history

This project was committed incrementally as it was built (schema → data
layer → middleware → models → controllers/validators → routes/app wiring →
frontend), rather than as a single bulk upload — see `git log` for the full,
descriptive commit history. Continue that pattern (small, descriptive
commits) as you customize the project further.

---

Good luck with your defense — know why every piece here exists, especially
the auth flow (`server/src/controllers/authController.js`) and the
transactional booking logic (`server/src/models/bookingModel.js`), since
those are the parts most likely to come up in questions.
