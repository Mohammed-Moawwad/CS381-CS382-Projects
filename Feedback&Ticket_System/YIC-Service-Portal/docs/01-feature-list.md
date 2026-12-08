# 01 – Feature List

Two modules of equal depth (Feedback and IT Tickets). Each has full CRUD, a role-based workflow and its own analytics, plus a shared Analytics Hub.

## Roles

| Role | Description |
|---|---|
| **Student** | Submits feedback about campus services and opens IT tickets |
| **Staff** | IT technician: works the tickets assigned to them (can also open tickets) |
| **Admin** | Manages users, reviews and answers feedback, assigns tickets, sees all analytics |

## Platform features

| ID | Feature |
|---|---|
| P1 | Register (students), login, logout using PHP sessions |
| P2 | Password hashing (`password_hash`), session regeneration on login, idle timeout, login lockout |
| P3 | Role-based access control on every API endpoint and every SPA view |
| P4 | Profile page: edit name, change password |
| P5 | Admin user management: list, search, create, edit role, activate/deactivate, delete |
| P6 | Role-aware dashboard with KPI cards and quick actions |
| P7 | Toast notifications, confirmation dialogs, loading and empty states |
| P8 | Responsive layout (mobile drawer menu, stacked cards, scrollable tables) |
| P9 | Activity log of important actions (admin view) |

## Module A – Student Feedback (about campus services)

| ID | Feature | Roles |
|---|---|---|
| A1 | Rate a campus service 1–5 with a comment, optionally anonymous | Student |
| A2 | Edit or delete own feedback while its status is `new` | Student |
| A3 | View own feedback history and the admin's response | Student |
| A4 | Browse, search and filter all feedback (service, rating, status, sentiment, date) | Admin |
| A5 | Set status `new` / `reviewed` / `responded` and write a response | Admin |
| A6 | Automatic keyword-based sentiment label (positive / neutral / negative) | System |
| A7 | Anonymous feedback never reveals the author to admins | System |
| A8 | CSV export of the filtered feedback | Admin |

## Module B – IT Support Tickets

| ID | Feature | Roles |
|---|---|---|
| B1 | Create a ticket (category, priority, title, description) | Student, Staff |
| B2 | List and track own tickets; filter by status; detail page with comments | Student, Staff |
| B3 | Add comments to a ticket | Reporter, assigned technician, Admin |
| B4 | Admin assigns a ticket to a technician and sets its priority | Admin |
| B5 | Technician moves a ticket `open → in progress → resolved` with a resolution note | Staff |
| B6 | Reporter confirms close or reopens, and rates the support (1–5) | Student, Staff |
| B7 | Edit or cancel own ticket while it is open and unassigned | Reporter |
| B8 | Admin searches, filters and deletes any ticket | Admin |
| B9 | SLA indicator: overdue when open longer than the priority limit (critical 4 h, high 24 h, medium 72 h, low 120 h) | System |

## Analytics Hub (CS382 – Data Analytics and Visualization)

| ID | Feature |
|---|---|
| H1 | Overview: KPI cards, feedback trend, sentiment split, tickets by category, average rating by service |
| H2 | Feedback analytics: rating distribution, monthly trend, sentiment, top and lowest rated services, response rate and time |
| H3 | Ticket analytics: by category and status, resolution time, technician workload, day × time heat map, satisfaction, overdue count |
| H4 | Department comparison: feedback rating, feedback count and tickets per department |
| H5 | Shared date-range filter on every dashboard |
| H6 | A data table and CSV export next to every chart |
| H7 | Aggregations are done in SQL (`GROUP BY`, date functions); charts are drawn in the browser with Chart.js |

## Out of scope

Course registration, payments, e-mail/SMS, file attachments, real-time updates.
