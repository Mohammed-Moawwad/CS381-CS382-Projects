# 03 – Database Design

Database name: `yic_insights` (MySQL 8, InnoDB, `utf8mb4_unicode_ci`). All access is through PDO prepared statements.

## ER diagram

```mermaid
erDiagram
    DEPARTMENTS ||--o{ USERS : "has"
    USERS ||--o{ FEEDBACK : "submits"
    USERS ||--o{ FEEDBACK_RESPONSES : "answers (admin)"
    USERS ||--o{ TICKETS : "reports (reporter_id)"
    USERS ||--o{ TICKETS : "works (assigned_to)"
    USERS ||--o{ TICKET_COMMENTS : "writes"
    USERS ||--o{ ACTIVITY_LOG : "performs"
    SERVICES ||--o{ FEEDBACK : "is rated in"
    FEEDBACK ||--o| FEEDBACK_RESPONSES : "receives (one)"
    TICKET_CATEGORIES ||--o{ TICKETS : "classifies"
    TICKETS ||--o{ TICKET_COMMENTS : "has"

    DEPARTMENTS {
        int id PK
        varchar code UK
        varchar name
    }
    USERS {
        int id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        enum role "student|staff|admin"
        varchar student_no UK "nullable"
        tinyint is_technician
        int department_id FK
        tinyint is_active
        tinyint failed_logins "login lockout counter"
        datetime locked_until "nullable"
        datetime created_at
    }
    SERVICES {
        int id PK
        varchar name UK
        varchar description
    }
    FEEDBACK {
        int id PK
        int user_id FK
        int service_id FK
        tinyint rating "1-5"
        text comment
        enum sentiment "positive|neutral|negative"
        tinyint is_anonymous
        enum status "new|reviewed|responded"
        datetime created_at
        datetime updated_at
    }
    FEEDBACK_RESPONSES {
        int id PK
        int feedback_id FK,UK
        int admin_id FK
        text response_text
        datetime created_at
    }
    TICKET_CATEGORIES {
        int id PK
        varchar name UK
    }
    TICKETS {
        int id PK
        int reporter_id FK
        int category_id FK
        int assigned_to FK "nullable"
        varchar title
        text description
        enum priority "low|medium|high|critical"
        enum status "open|in_progress|resolved|closed"
        text resolution_note
        tinyint satisfaction_rating "nullable"
        datetime created_at
        datetime updated_at
        datetime resolved_at
    }
    TICKET_COMMENTS {
        int id PK
        int ticket_id FK
        int user_id FK
        text body
        datetime created_at
    }
    ACTIVITY_LOG {
        int id PK
        int user_id FK
        varchar action
        varchar entity
        int entity_id
        datetime created_at
    }
```

## Tables, keys and constraints

| Table | Primary key | Foreign keys | Unique / check constraints |
|---|---|---|---|
| `departments` | `id` | – | `code` unique |
| `users` | `id` | `department_id` → departments | `email` unique, `student_no` unique; `role` enum |
| `services` | `id` | – | `name` unique |
| `feedback` | `id` | `user_id`, `service_id` | `rating` 1–5 |
| `feedback_responses` | `id` | `feedback_id` (cascade), `admin_id` | `feedback_id` unique (one response per feedback, edited in place) |
| `ticket_categories` | `id` | – | `name` unique |
| `tickets` | `id` | `reporter_id`, `category_id`, `assigned_to` (null) | `satisfaction_rating` 1–5 or null |
| `ticket_comments` | `id` | `ticket_id` (cascade), `user_id` | – |
| `activity_log` | `id` | `user_id` (null) | – |

Indexes for analytics filters: `feedback(created_at)`, `feedback(service_id)`, `feedback(status)`, `tickets(status, created_at)`, `tickets(assigned_to)`, `tickets(reporter_id)`.

## Business rules (enforced in PHP services, and by constraints where possible)

- **Feedback** (`FeedbackService`): editable or deletable by its owner only while `status = 'new'`; sentiment is computed from the rating and keyword lists; anonymous feedback hides the author from everyone except the author.
- **Tickets** (`TicketService`): allowed transitions `open → in_progress → resolved → closed`, plus `resolved → open` (reopen); only an admin assigns, and only to a technician; only the assigned technician (or an admin) moves a ticket forward; `resolution_note` is required on `resolved`; the satisfaction rating is allowed only after `resolved`; only the reporter can edit or cancel, and only while it is open and unassigned.
- **SLA** thresholds for "overdue": critical 4 h, high 24 h, medium 72 h, low 120 h from `created_at` while the ticket is open or in progress.
- **Login** (`AuthService`): after 5 failed attempts `locked_until` is set 5 minutes ahead.

## Seed data (≥ 10 records in every table)

| Table | Seed rows | Notes |
|---|---|---|
| `departments` | 10 | CS, IT, EE, ME, CH, CV, BA, EN, MA, PH |
| `users` | 40 | 2 admins, 8 technicians, 30 students; documented demo password per role |
| `services` | 10 | Library, Cafeteria, Wi-Fi, Registration Office, Student Affairs, Transport, Health Clinic, Sports, Career Center, Parking |
| `feedback` | 120 | Spread over 6 months, mixed sentiment, some anonymous |
| `feedback_responses` | ~85 | |
| `ticket_categories` | 10 | Wi-Fi, Account Access, Hardware, Software, Printer, LMS, Email, Lab PC, Network, Other |
| `tickets` | 100 | All statuses, spread over 6 months, with resolution times |
| `ticket_comments` | ~190 | |
| `activity_log` | 50 | |

The seed is generated deterministically by `database/tools/generate_seed.php` (fixed random seed). The output is committed as `database/seed.sql`; `database/install_all.sql` combines schema + seed + the limited app user for one-click installation.
