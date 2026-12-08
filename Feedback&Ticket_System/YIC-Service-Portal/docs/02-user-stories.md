# 02 – User Stories

Format: **As a** [user], **I want to** [action], **so that** [benefit].

## Platform

| # | Story | Acceptance |
|---|---|---|
| US-01 | As a **new student**, I want to register with my name, email, student number and password, so that I can use the portal. | Validation on client and server; duplicate email rejected; password hashed |
| US-02 | As a **user**, I want to log in and log out securely, so that my data is protected. | Session regenerated on login; five failed logins lock the account for 5 minutes |
| US-03 | As a **user**, I want a dashboard matching my role, so that I reach my common tasks quickly. | Different KPI cards and links per role |
| US-04 | As an **admin**, I want to manage users and roles, so that technicians get the right permissions. | Create, edit, deactivate, delete with confirmation |
| US-05 | As a **user**, I want to change my profile and password, so that my account stays current. | Current password required |

## Feedback

| # | Story | Acceptance |
|---|---|---|
| US-06 | As a **student**, I want to rate a campus service from 1 to 5 with a comment, so that the college knows my experience. | Service and rating required; comment 10–1000 characters |
| US-07 | As a **student**, I want to submit feedback anonymously, so that I can be honest. | Admins never see the author of anonymous feedback |
| US-08 | As a **student**, I want to edit or delete my feedback before it is reviewed, so that I can correct mistakes. | Blocked once the status is not `new` |
| US-09 | As a **student**, I want to see the admin's response to my feedback, so that I know it was heard. | Response shown in my history |
| US-10 | As an **admin**, I want to filter feedback by service, rating, status, sentiment and date, so that I find issues fast. | Combined filters, pagination |
| US-11 | As an **admin**, I want to respond to feedback and change its status, so that I can track follow-up. | Status `new → reviewed → responded` |
| US-12 | As an **admin**, I want charts of ratings, trends and sentiment, so that I can spot problems early. | Charts + data table + CSV |
| US-13 | As an **admin**, I want to export the filtered feedback as CSV, so that I can use it in reports. | Respects the active filters |

## IT Tickets

| # | Story | Acceptance |
|---|---|---|
| US-14 | As a **student**, I want to submit an IT ticket with a category and priority, so that my problem gets fixed. | Appears in my list as `open` |
| US-15 | As a **user**, I want to track ticket status and read comments, so that I know the progress. | Status badge + comment thread |
| US-16 | As a **user**, I want to cancel or edit my ticket before assignment, so that I can fix a wrong request. | Only while `open` and unassigned |
| US-17 | As an **admin**, I want to assign a ticket to a technician, so that work is distributed. | Only technicians can be chosen |
| US-18 | As a **technician**, I want to see my assigned tickets and update their status, so that I can manage my workload. | Only my own tickets are editable |
| US-19 | As a **technician**, I want to add a resolution note, so that the user understands the fix. | Required when marking `resolved` |
| US-20 | As a **user**, I want to rate the support after resolution or reopen the ticket, so that quality is measured. | Rating 1–5; reopen returns to `open` |
| US-21 | As an **admin**, I want overdue tickets highlighted, so that I act on delayed issues. | SLA by priority |
| US-22 | As an **admin**, I want charts of ticket volume, resolution time and technician workload, so that I can allocate staff. | Charts + data table |
| US-23 | As an **admin**, I want to search and filter all tickets, so that I can audit support activity. | Filter by status, category, priority, technician |

## Analytics Hub

| # | Story | Acceptance |
|---|---|---|
| US-24 | As an **admin**, I want one overview of feedback and tickets, so that I get a college-wide picture. | KPI cards + 4 charts |
| US-25 | As an **admin**, I want to filter every chart by date range, so that I can compare periods. | Shared filter bar |
| US-26 | As an **admin**, I want to compare departments, so that I find patterns in feedback and tickets. | Combined chart |
| US-27 | As a **user with low vision**, I want a data table next to each chart, so that I can read the numbers. | Table toggle |
| US-28 | As an **admin**, I want to export analytics data as CSV, so that I can use it elsewhere. | One button per chart |
