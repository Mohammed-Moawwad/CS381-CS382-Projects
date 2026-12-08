# YIC Insights – Test Plan

Three layers of testing are used. Run the automated ones first, then walk through the manual checklist for the demo.

## 1. Automated API tests (`tests/api.test.js`)

Starts PHP's built-in server and drives the real HTTP API as every role (83 checks):

```text
node tests/api.test.js
```

Requirements: Node 18+, PHP 8.1+, the database installed (`database/install_all.sql`). Optional variables: `PHP_BIN`, `TEST_PORT`, `YIC_DB_HOST`, `YIC_DB_PORT`, `YIC_DB_USER`, `YIC_DB_PASS`.
The tests delete the records they create, so use a development database.

Covered: CSRF (missing and wrong token), session cookie flags, login errors that do not reveal whether an email exists, 5-failure lockout, SQL-injection payloads in login, search, filters and dates, mass assignment on registration, IDOR checks (another student's feedback and tickets), role restrictions on admin endpoints, deactivated accounts losing access immediately, the feedback rules (anonymity, locking after review), the full ticket workflow, and every analytics endpoint including date filters. The removed course-registration endpoints are checked to return 404.

## 2. Browser checks performed (recorded results)

| Check | Result |
|---|---|
| Stored XSS payloads (`<img onerror>`, `"><script>`) in feedback, tickets, comments and user names, rendered on all pages and dialogs | No script executed, no injected elements |
| Content Security Policy violations while using all pages | none |
| axe-core (WCAG 2.1 A + AA) on every view and dialog, student and admin | 0 violations |
| Horizontal overflow on mobile (390 px) | none |

## 3. Manual checklist (demo / viva)

Demo accounts: `student@yic.edu.sa`, `tech@yic.edu.sa`, `admin@yic.edu.sa` (passwords are in the README).

### Student
- [ ] Register a new account: invalid fields show messages; a duplicate email is rejected; valid data works
- [ ] Feedback: submit with empty fields (errors), submit a valid rating for a service, submit anonymously, edit, delete
- [ ] Tickets: create, add a comment, edit while open and unassigned, rate after resolution, close
- [ ] Open `#/admin/users` directly: access denied (403 page)
- [ ] The menu only shows Dashboard, Feedback, IT Tickets, Profile
- [ ] Mobile width: the menu drawer opens, tables turn into cards

### IT technician
- [ ] Work queue shows only assigned tickets; overdue count is visible
- [ ] Start work; resolve without a note (rejected); resolve with a note
- [ ] Cannot open tickets that belong to other people; cannot read feedback

### Admin
- [ ] Analytics Hub: all 4 tabs render; the date filter changes the numbers; table toggle and CSV export work
- [ ] Feedback review: filter by service, respond (status becomes responded), delete
- [ ] Tickets: filter, assign a technician, change priority
- [ ] Users: add, edit role, deactivate (that user is logged out on the next click), delete; cannot demote or delete yourself
- [ ] Activity log shows the actions above

### Security spot checks (good for the viva)
- [ ] Log in with `' OR '1'='1` as the email: rejected with the normal error
- [ ] Type `<script>alert(1)</script>` into a ticket title: shown as text, nothing runs
- [ ] Five wrong passwords lock the account for 5 minutes
- [ ] Remove the CSRF header from a request in the browser dev tools: the server answers 403
