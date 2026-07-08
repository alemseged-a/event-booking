# Entity–Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ EVENTS : "organizes"
    USERS ||--o{ BOOKINGS : "makes"
    USERS ||--o{ REFRESH_TOKENS : "owns"
    CATEGORIES ||--o{ EVENTS : "classifies"
    VENUES ||--o{ EVENTS : "hosts"
    EVENTS ||--o{ BOOKINGS : "receives"

    USERS {
        int id PK
        string full_name
        string email UK
        string password_hash
        string role
        datetime created_at
    }

    REFRESH_TOKENS {
        int id PK
        int user_id FK
        string token UK
        datetime expires_at
        datetime created_at
    }

    CATEGORIES {
        int id PK
        string name UK
    }

    VENUES {
        int id PK
        string name
        string address
        string city
        int capacity
    }

    EVENTS {
        int id PK
        string title
        string description
        int category_id FK
        int venue_id FK
        int organizer_id FK
        datetime start_time
        datetime end_time
        decimal price
        int total_seats
        int seats_booked
        string status
        datetime created_at
    }

    BOOKINGS {
        int id PK
        string booking_reference UK
        int user_id FK
        int event_id FK
        int seats_booked
        decimal total_price
        string status
        datetime created_at
    }
```

## Relationship summary

- A **user** with role `admin` can organize many **events** (`events.organizer_id`).
- A **user** (any role) can make many **bookings**; a **booking** belongs to exactly one user and one event.
- An **event** belongs to one **category** and one **venue** (both optional/nullable).
- **Refresh tokens** are persisted per user so sessions can be revoked (logout / rotation) instead of trusting a long-lived stateless token.
- `events.seats_booked` is kept in sync with the sum of active bookings' `seats_booked` via the booking creation/cancellation logic in `bookingModel.js`, and is protected by a `CHECK (seats_booked <= total_seats)` constraint at the database level.
