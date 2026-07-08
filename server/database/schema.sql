-- ============================================================
-- Event Booking System — Database Schema (DDL)
-- Engine: SQLite (relational). Portable to Postgres/MySQL with
-- minor type adjustments (AUTOINCREMENT -> SERIAL, etc).
-- ============================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------
-- USERS
-- Stores application users. Passwords are always hashed
-- (see server/src/utils/hash.js) — never stored in plain text.
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name       TEXT NOT NULL,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- REFRESH TOKENS
-- Persisted refresh tokens so they can be revoked (logout,
-- rotation) instead of trusting a stateless token forever.
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL,
    token           TEXT NOT NULL UNIQUE,
    expires_at      DATETIME NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- CATEGORIES
-- e.g. "Music", "Tech Conference", "Sports"
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL UNIQUE
);

-- ---------------------------------------------------------
-- VENUES
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS venues (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    address         TEXT,
    city            TEXT,
    capacity        INTEGER NOT NULL CHECK (capacity > 0)
);

-- ---------------------------------------------------------
-- EVENTS
-- organizer_id points at the admin user who created the event.
-- seats_booked is denormalized on purpose (avoids counting all
-- bookings on every read) and is kept correct transactionally
-- inside bookingModel.create / cancel.
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           TEXT NOT NULL,
    description     TEXT,
    category_id     INTEGER,
    venue_id        INTEGER,
    organizer_id    INTEGER NOT NULL,
    start_time      DATETIME NOT NULL,
    end_time        DATETIME,
    price           DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    total_seats     INTEGER NOT NULL CHECK (total_seats > 0),
    seats_booked    INTEGER NOT NULL DEFAULT 0 CHECK (seats_booked >= 0),
    status          TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'cancelled')),
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
    FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE SET NULL,
    FOREIGN KEY (organizer_id) REFERENCES users (id) ON DELETE CASCADE,
    CHECK (seats_booked <= total_seats)
);

-- ---------------------------------------------------------
-- BOOKINGS
-- One row per booking transaction. A user may book more than
-- one seat in a single booking (seats_booked here = quantity).
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_reference   TEXT NOT NULL UNIQUE,
    user_id             INTEGER NOT NULL,
    event_id            INTEGER NOT NULL,
    seats_booked        INTEGER NOT NULL DEFAULT 1 CHECK (seats_booked > 0),
    total_price         DECIMAL(10,2) NOT NULL CHECK (total_price >= 0),
    status              TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- Helpful indexes
-- ---------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_events_status_start ON events (status, start_time);
CREATE INDEX IF NOT EXISTS idx_events_category ON events (category_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings (event_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens (user_id);
