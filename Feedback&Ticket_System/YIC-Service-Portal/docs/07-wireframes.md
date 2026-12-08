# 07 – Wireframe Specifications

CS381 requires **hand-drawn wireframes (minimum 5 pages)** as a photo or scan of paper sketches. Below are 7 layouts to sketch. Draw them on paper, photograph them, and place the images in `docs/wireframes/` for the report.

Shared layout: **top header** (logo, page title, user menu), **sidebar** navigation on desktop that becomes a **hamburger drawer** on mobile, **main content**, **footer**.

## W1 – Login / Register

```text
+--------------------------------------------------------+
|                 [YIC logo]  YIC Insights                |
|  +------------------------+  +----------------------+  |
|  |  Welcome back          |  |  Hero panel          |  |
|  |  Email    [__________]  |  |  "Feedback · IT      |  |
|  |  Password [__________]  |  |   support · analytics"|  |
|  |  [ Login ]  Register ›  |  +----------------------+  |
|  +------------------------+                            |
+--------------------------------------------------------+
```
Mobile: hero hidden, form full width. Inline validation messages under each field.

## W2 – Dashboard (role-based)

```text
+---------+----------------------------------------------+
| Sidebar | Hello, Abdulmalik        [Profile ▾]          |
| ------- | +------+ +------+ +------+ +------+          |
| Dash    | |KPI 1 | |KPI 2 | |KPI 3 | |KPI 4 |          |
| Feedback| +------+ +------+ +------+ +------+          |
| Tickets | +-----------------+  +-------------------+   |
| Profile | | Recent tickets  |  | Quick actions     |   |
|         | | • ticket        |  | [Report problem]  |   |
|         | | • ticket        |  | [Give feedback]   |   |
|         | +-----------------+  +-------------------+   |
+---------+----------------------------------------------+
```
Mobile: KPI cards 2×2, then stacked panels.

## W3 – Feedback: submit + history (student)

```text
+---------+----------------------------------------------+
| Sidebar | My feedback                  [+ New feedback] |
|         | +------------------------------------------+ |
|         | | Library        [new] [positive]          | |
|         | | ★★★★☆  "Great study spaces…"             | |
|         | | Admin response: …              [Edit][✕] | |
|         | +------------------------------------------+ |
|         | Form: Service [▾]  Rating ★★★★★              |
|         |       Comment [textarea]  [ ] Anonymous      |
|         |       [ Submit feedback ]                     |
+---------+----------------------------------------------+
```

## W4 – IT tickets: list + detail

```text
+---------+----------------------------------------------+
| Sidebar | IT Tickets                    [+ New ticket]  |
|         | Tabs: All | Open | In progress | Resolved     |
|         | +-----+----------------+------+-------+-----+ |
|         | | #   | Title          | Prio | Status| Age | |
|         | | 101 | Wi-Fi drops    | High | Open  | 5h  | |
|         | +-----+----------------+------+-------+-----+ |
|         | Detail: title, badges, description             |
|         |  Timeline/comments  [add comment][Send]        |
|         |  Resolved? ★★★★★ rating  [Confirm][Reopen]     |
+---------+----------------------------------------------+
```
Mobile: the table becomes stacked cards.

## W5 – Technician work queue

```text
+---------+----------------------------------------------+
| Sidebar | My work queue                                 |
|         | [Active 8] [Overdue 2] [Resolved 14]          |
|         | Tabs: Active | Resolved / closed | All        |
|         | table of assigned tickets → ticket detail     |
|         | detail actions: [Start work] [Mark resolved]  |
+---------+----------------------------------------------+
```

## W6 – Analytics Hub (admin)

```text
+---------+----------------------------------------------+
| Sidebar | Analytics Hub                                 |
|         | Tabs: Overview | Feedback | Tickets | Compare |
|         | Filters: [From][To] [Apply] [Reset]            |
|         | KPIs: [Avg rating][Open tickets][Satisf.][Users]|
|         | +----------------------+ +------------------+ |
|         | | Feedback trend (line)| | Sentiment (donut)| |
|         | +----------------------+ +------------------+ |
|         | +----------------------+ +------------------+ |
|         | | Tickets by cat (bar) | | Rating by service| |
|         | +----------------------+ +------------------+ |
|         | [Chart | Table] toggle on each panel   [CSV ⬇]  |
+---------+----------------------------------------------+
```

## W7 – Admin: users / feedback review / ticket assignment

```text
+---------+----------------------------------------------+
| Sidebar | Manage Users             [+ Add user] [Search]|
|         | +----+-----------+---------+--------+-------+ |
|         | | ID | Name      | Role    | Active | Actions| |
|         | +----+-----------+---------+--------+-------+ |
|         | Edit dialog: Name, Email, Role ▾, Technician ☐ |
|         |              [Save] [Cancel]                   |
+---------+----------------------------------------------+
```
The same table + dialog pattern is reused for feedback review (status + response box) and ticket assignment (technician dropdown).

## Sketching checklist

- [ ] W1–W7 sketched on paper (minimum 5 required)
- [ ] Each sketch labelled with page name and role
- [ ] Mobile variant sketched for at least W2 and W4
- [ ] Photos placed in `docs/wireframes/` (`W1-login.jpg` …)
