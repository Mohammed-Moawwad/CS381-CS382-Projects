# 06 – Folder Structure

```text
YIC-Service-Portal/
├── index.html                  # SPA shell (single HTML entry, semantic layout, CSP meta tag)
├── .htaccess  .gitignore
├── api/
│   ├── index.php               # Front controller (every /api request)
│   └── .htaccess               # Optional pretty URLs
├── config/
│   ├── config.php              # DB settings (env / config.local.php overrides), security limits
│   └── routes.php              # Route table: method, pattern, Controller@action, allowed roles
├── src/                        # PHP OOP code (autoloaded, namespace YIC\...)
│   ├── Core/                   # Autoloader, Config, Container, Database, Router, Request, Response, Session, Validator
│   ├── Exceptions/             # HttpException and its subclasses
│   ├── Contracts/              # RepositoryInterface
│   ├── Models/                 # BaseModel, User, Feedback, Ticket (domain behaviour)
│   ├── Repositories/           # PDO data access + AnalyticsRepository
│   ├── Services/               # AuthService, UserService, FeedbackService, TicketService, AnalyticsService, ActivityLogger
│   ├── Controllers/            # Thin HTTP controllers
│   └── Middleware/             # AuthMiddleware, RoleMiddleware, CsrfMiddleware
├── database/
│   ├── schema.sql              # CREATE TABLE statements
│   ├── seed.sql                # Sample data (>= 10 rows per table)
│   ├── create_app_user.sql     # Limited MySQL account used by PHP
│   ├── install_all.sql         # The three files above in one (run this in MySQL Workbench)
│   ├── install.bat             # Optional command-line installer
│   └── tools/generate_seed.php # Deterministic seed generator
├── assets/
│   ├── css/                    # variables, base, layout, components, responsive
│   ├── img/                    # Royal Commission / YIC logo
│   ├── vendor/                 # jquery.min.js, chart.umd.js (local copies)
│   └── js/
│       ├── app.js              # Bootstrap: creates App, registers routes
│       ├── core/               # config, helpers, ApiClient, AuthManager, Router
│       ├── models/             # BaseModel, User, FeedbackItem, TicketItem
│       ├── views/              # One class per page (BaseView subclasses)
│       └── components/         # FormValidator, ChartFactory, DataTable, Toast, Modal
├── tests/
│   ├── api.test.js             # Automated API tests (node tests/api.test.js)
│   ├── dev-router.php          # Router for PHP's built-in server
│   └── TEST-PLAN.md            # Automated + manual test plan
└── docs/                       # Planning documents and diagrams
```

## Conventions

- PHP: one class per file, class name = file name, namespace `YIC\<Folder>`.
- JS: ES6 classes, one class per file, PascalCase for classes, camelCase for members.
- CSS: BEM-like class names, design tokens in `variables.css`, mobile-first media queries.
- SQL: snake_case plural table names, `id` primary keys, `<table>_id` foreign keys.
- No debug output (`var_dump`, `console.log`) in the final code.
