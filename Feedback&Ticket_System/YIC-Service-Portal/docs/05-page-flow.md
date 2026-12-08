# 05 – Page Flow

SPA routes use hash URLs (`#/path`). The router checks the user's role before rendering a view and shows a 403 page when access is not allowed.

## 1. Entry flow (all users)

```mermaid
flowchart LR
    A(["Open site"]) --> B{"Logged in?"}
    B -->|No| C["Login"]
    C -->|"new student"| D["Register"]
    D --> C
    C -->|"success"| E["Dashboard"]
    B -->|Yes| E
    E --> F["Profile"]
    E --> G(["Logout"])
    G --> C
```

## 2. Student journey

```mermaid
flowchart TD
    D["Student Dashboard"]
    D --> F["Feedback"]
    D --> T["IT Tickets"]
    F --> F1["New feedback"]
    F --> F2["View response / edit / delete"]
    T --> T1["New ticket"]
    T --> T2["Ticket detail"]
    T2 --> T3["Comment"]
    T2 --> T4["Rate or reopen"]
```

## 3. Staff (IT technician) journey

```mermaid
flowchart TD
    D["Technician Dashboard"]
    D --> W["My Work"]
    D --> T["IT Tickets"]
    W --> W1["Ticket detail"]
    W1 --> W2["Set in progress"]
    W2 --> W3["Resolve + note"]
    T --> T1["New ticket"]
```

## 4. Admin journey

```mermaid
flowchart TD
    D["Admin Dashboard"]
    D --> A["Analytics Hub"]
    D --> F["Review Feedback"]
    D --> T["Manage Tickets"]
    D --> U["Users"]
    D --> L["Activity Log"]
    A --> A1["Overview"]
    A --> A2["Feedback analytics"]
    A --> A3["Ticket analytics"]
    A --> A4["Compare departments"]
    F --> F1["Respond and set status"]
    T --> T1["Assign technician"]
    T --> T2["Change priority / delete"]
    U --> U1["Create / edit role / deactivate"]
```

## Route table

| Route | View | Roles |
|---|---|---|
| `#/login`, `#/register` | Auth views | public |
| `#/dashboard` | Role-based dashboard | all |
| `#/profile` | Profile + password | all |
| `#/feedback`, `#/feedback/new` | My feedback / submit | student |
| `#/tickets`, `#/tickets/new`, `#/tickets/:id` | My tickets, create, detail | student, staff (detail: admin too) |
| `#/my-work` | Technician queue | staff |
| `#/analytics`, `#/analytics/:module` | Analytics Hub (`overview`, `feedback`, `tickets`, `compare`) | admin |
| `#/admin/feedback` | Review and respond | admin |
| `#/admin/tickets` | Assign and manage | admin |
| `#/admin/users` | User management | admin |
| `#/admin/activity` | Activity log | admin |

## Navigation per role

- **Student:** Dashboard · Feedback · IT Tickets · Profile
- **Staff:** Dashboard · My Work · IT Tickets · Profile
- **Admin:** Dashboard · Analytics Hub · Feedback · Tickets · Users · Activity Log · Profile
