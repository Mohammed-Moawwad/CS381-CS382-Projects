# YIC Insights – Planning Documents

A single project that satisfies **CS381 (Web Application Development)** and **CS382 (Object Oriented Web Development)**.

| Item | Decision |
|---|---|
| Name | **YIC Insights** – Feedback and IT Support portal with analytics for Yanbu Industrial College |
| CS381 modules | Student Feedback System and IT Support Tickets (two modules of equal depth) |
| CS382 domain | Data Analytics and Visualization Web Application |
| Front end | jQuery Single Page Application (hash routing), vanilla CSS3 (responsive), Chart.js |
| Back end | PHP 8 (OOP) with PDO + prepared statements, JSON API |
| Database | MySQL 8 (MySQL Workbench / Laragon) |
| Roles | `student`, `staff` (IT technician), `admin` |
| Theme | YIC / Royal Commission palette: deep blue and purple with cyan and green accents |
| Server | Laragon (Apache + PHP + MySQL) |

## Documents

1. [01-feature-list.md](01-feature-list.md) – features per module and role
2. [02-user-stories.md](02-user-stories.md) – user stories with acceptance notes
3. [03-database-design.md](03-database-design.md) – ER diagram, tables, keys, seed rules
4. [04-architecture.md](04-architecture.md) – architecture, OOP class design, API list, security plan
5. [05-page-flow.md](05-page-flow.md) – navigation flow per role
6. [06-folder-structure.md](06-folder-structure.md) – file layout
7. [07-wireframes.md](07-wireframes.md) – 7 wireframe specs (to hand-draw and photograph)

## Scope decision

An earlier plan also included course registration (courses, sections, schedule, waitlist). It was removed on purpose to keep the system focused: students now only use **tickets** and **feedback**. Feedback is about **campus services**.

## Requirement traceability

| Requirement | Where it is covered |
|---|---|
| CS381 Phase 1: wireframes (5+), architecture, folder structure, ER, page flow, feature list, 8+ user stories | docs 07, 04, 06, 03, 05, 01, 02 |
| CS381 Phase 2: 5+ semantic HTML views, responsive CSS, JS validation | `index.html` + `assets/` |
| CS381 Phase 3: SQL with 10+ rows per table, PDO CRUD, register/login/logout with sessions, 2+ roles | `database/`, `src/` |
| CS381 Phase 4: input validation, XSS prevention, CSRF tokens | `src/Core`, `src/Middleware`, `tests/` |
| CS382: SPA (jQuery), PHP backend, MySQL, auth + roles | whole project |
| CS382: JavaScript OOP, PHP OOP, DB integration, client–server integration | doc 04 |
