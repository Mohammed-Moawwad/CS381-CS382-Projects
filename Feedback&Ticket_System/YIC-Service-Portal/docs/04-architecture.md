# 04 – System Architecture

## 1. Layered architecture (Client → Server → Database)

```mermaid
flowchart LR
    subgraph Client["Client (Browser)"]
        SPA["index.html SPA shell"]
        R["Router (hash)"]
        V["Views + Components (jQuery)"]
        M["JS Models (OOP)"]
        API["ApiClient (jQuery AJAX)"]
        CH["Chart.js"]
        SPA --> R --> V --> M --> API
        V --> CH
    end
    subgraph Server["Server (Apache + PHP 8)"]
        FC["api/index.php Front Controller"]
        MW["Middleware: CSRF, Auth, Role"]
        CT["Controllers"]
        SV["Services (business rules)"]
        RP["Repositories (PDO)"]
        FC --> MW --> CT --> SV --> RP
    end
    subgraph DB["MySQL: yic_insights"]
        T[("9 tables")]
    end
    API -- "HTTP JSON  (X-CSRF-Token, session cookie)" --> FC
    RP -- "PDO prepared statements" --> T
    FC -- "JSON response" --> API
```

**Data flow example: a technician resolves a ticket**
1. The technician fills in the resolution note → `TicketDetailView` calls `POST api/index.php/tickets/7/status`.
2. `ApiClient` adds the `X-CSRF-Token` header and sends JSON.
3. Front controller → CSRF + authentication + role middleware → `TicketController::status`.
4. `TicketService` loads the `Ticket` model, checks the transition and the actor, and requires the note.
5. `TicketRepository` updates the row; the JSON envelope returns and the view refreshes.

## 2. Technology rules

- No build step: static files served by Apache; jQuery and Chart.js live in `assets/vendor/`.
- No Composer: a small PSR-4 style autoloader in `src/Core/Autoloader.php`.
- All requests and responses are JSON. Envelope: `{ "ok": true, "data": ... }` or `{ "ok": false, "error": { "code", "message", "fields" } }`.
- The API is reached as `api/index.php/<route>`, so no Apache rewrite rules (`.htaccess`) are required.

## 3. PHP OOP design (CS382: PHP OOP + Database Integration)

```mermaid
classDiagram
    class Database {
        -PDO pdo
        +getInstance(config) Database
        +query(sql, params)
        +fetchAll() fetchOne() fetchValue()
        +transaction(callable)
    }
    class Container { +get(class) autowires constructor types }
    class Router { +add(method, pattern, handler, access) +dispatch(Request) }
    class Request
    class Response
    class Session { +start() +login(id) +logout() +csrfToken() }
    class Validator { +validate(data, rules) }
    class BaseModel { <<abstract>> #array attributes +toArray() }
    class User { +isAdmin() +isTechnician() +verifyPassword() +toPublic() }
    class Feedback { +sentimentFor(rating, comment)$ +isLocked() }
    class Ticket { +isOverdue() +canTransitionTo(status) +isEditableByReporter(user) }
    BaseModel <|-- User
    BaseModel <|-- Feedback
    BaseModel <|-- Ticket

    class RepositoryInterface { <<interface>> +find(id) +delete(id) }
    class BaseRepository { <<abstract>> #Database db #fillable +find(id) +delete(id) }
    class UserRepository
    class FeedbackRepository
    class TicketRepository
    class LookupRepository
    class ActivityRepository
    class AnalyticsRepository
    RepositoryInterface <|.. BaseRepository
    BaseRepository <|-- UserRepository
    BaseRepository <|-- FeedbackRepository
    BaseRepository <|-- TicketRepository
    BaseRepository --> Database

    class AuthService { +login() +register() +logout() +changePassword() }
    class UserService
    class FeedbackService { +create() +update() +respond() +setStatus() }
    class TicketService { +create() +assign() +changeStatus() +rate() }
    class AnalyticsService { +overview() +feedback() +tickets() +compare() }
    class ActivityLogger

    class BaseController { <<abstract>> }
    class AuthController
    class UserController
    class FeedbackController
    class TicketController
    class AnalyticsController
    class LookupController
    BaseController <|-- AuthController
    BaseController <|-- UserController
    BaseController <|-- FeedbackController
    BaseController <|-- TicketController
    BaseController <|-- AnalyticsController
    BaseController <|-- LookupController

    AuthController --> AuthService
    UserController --> UserService
    FeedbackController --> FeedbackService
    TicketController --> TicketService
    AnalyticsController --> AnalyticsService
    AuthService --> UserRepository
    FeedbackService --> FeedbackRepository
    TicketService --> TicketRepository
    AnalyticsService --> AnalyticsRepository
```

OOP principles to point out in the viva:
- **Encapsulation**: the PDO connection is private to `Database`; models expose behaviour (`Ticket::isOverdue`) instead of raw rows.
- **Inheritance**: `BaseModel`, `BaseRepository`, `BaseController` are abstract parents.
- **Interfaces / polymorphism**: `RepositoryInterface` implemented by `BaseRepository`.
- **Abstraction**: controllers depend on services; services depend on repositories.
- **Singleton**: `Database::getInstance()`.
- **Dependency injection**: `Container` auto-wires constructor dependencies by type.
- **Custom exceptions**: `ValidationException`, `AuthenticationException`, `AuthorizationException`, `NotFoundException`, `BusinessRuleException` map to HTTP codes.

## 4. JavaScript OOP design (CS382: JavaScript OOP)

ES6 classes loaded as plain scripts, namespace `YIC`.

```mermaid
classDiagram
    class App { +init() +registerRoutes() +showLayout() }
    class ApiClient { -csrfToken +get() +post() +put() +delete() }
    class Router { -routes +register(path, view, roles) +resolve() }
    class AuthManager { -user +login() +logout() +menu() }
    class BaseModel { <<abstract>> +fromJSON() +fromList() }
    class User { +roleLabel +isTechnician }
    class FeedbackItem { +canEdit(user) +isLocked }
    class TicketItem { +nextStatuses(user) +canEdit(user) +canRate(user) }
    BaseModel <|-- User
    BaseModel <|-- FeedbackItem
    BaseModel <|-- TicketItem

    class BaseView { <<abstract>> +mount() +template() +bindEvents() +destroy() }
    class LoginView
    class DashboardView
    class FeedbackListView
    class FeedbackFormView
    class TicketListView
    class TicketDetailView
    class MyWorkView
    class AnalyticsView
    class AdminFeedbackView
    class AdminTicketsView
    class AdminUsersView
    BaseView <|-- LoginView
    BaseView <|-- DashboardView
    BaseView <|-- FeedbackListView
    BaseView <|-- FeedbackFormView
    BaseView <|-- TicketListView
    BaseView <|-- TicketDetailView
    BaseView <|-- MyWorkView
    BaseView <|-- AnalyticsView
    BaseView <|-- AdminFeedbackView
    BaseView <|-- AdminTicketsView
    BaseView <|-- AdminUsersView

    class FormValidator
    class ChartFactory
    class DataTable
    class Toast
    class Modal
    App --> Router
    App --> AuthManager
    Router --> BaseView
    BaseView --> ApiClient
    BaseView --> ChartFactory
    BaseView --> FormValidator
```

## 5. API plan

All routes are under `api/index.php/`. `A` = admin, `S` = staff (technician), `T` = student, `*` = any logged-in user.

| Method & path | Roles | Purpose |
|---|---|---|
| `GET auth/csrf` | public | Get the CSRF token |
| `POST auth/register`, `POST auth/login`, `POST auth/logout`, `GET auth/me` | public | Session handling |
| `PUT profile`, `PUT profile/password` | * | Profile |
| `GET lookups/departments` | public | Departments for the register form |
| `GET lookups` | * | Departments, services, ticket categories, technicians |
| `GET/POST users`, `PUT/DELETE users/{id}` | A | User management |
| `GET activity` | A | Activity log |
| `GET feedback`, `POST feedback`, `PUT feedback/{id}`, `DELETE feedback/{id}` | T (own) / A (all) | Feedback CRUD |
| `POST feedback/{id}/response`, `PUT feedback/{id}/status` | A | Respond, set status |
| `GET/POST tickets`, `GET/PUT/DELETE tickets/{id}` | * (scoped in `TicketService`) | Ticket CRUD |
| `POST tickets/{id}/assign` | A | Assign technician |
| `POST tickets/{id}/status`, `/comments`, `/rating` | A / S / reporter | Workflow |
| `GET analytics/overview|feedback|tickets|compare` | A | Aggregated JSON with date filters |

## 6. Security plan

| Threat | Control |
|---|---|
| SQL injection | PDO with `ATTR_EMULATE_PREPARES=false`, prepared statements only, whitelisted writable columns |
| XSS | Every dynamic value is escaped on render (`escapeHtml` / jQuery `.text()`); CSP meta tag with no inline scripts |
| CSRF | Per-session token required in `X-CSRF-Token` on every non-GET request; `SameSite=Lax` cookie |
| Session fixation / hijack | `session_regenerate_id(true)` on login and logout, `HttpOnly` cookie, 30 minute idle timeout |
| Password storage | `password_hash` (bcrypt) / `password_verify` |
| Broken access control | Role middleware on every route plus ownership checks in the services |
| Brute force | After 5 failed logins the account is locked for 5 minutes; the error never reveals whether the email exists |
| Information leakage | Generic errors, stack traces only in debug mode, `X-Powered-By` removed |
| Input validation | Same rules on the client (usability) and the server (authoritative) |
| Direct file access | `.htaccess` deny rules plus `index.html` guards (Laragon ignores `.htaccess`, see the limitation noted in the report) |
