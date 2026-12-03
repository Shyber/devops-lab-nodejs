# CIRS — current architecture and contracts

This document describes the MongoDB/React implementation and the audit follow-up branch. Historical PostgreSQL proposals and SQLite/vanilla Lab 6 snapshots remain preserved in the original course archives and [the historical document](history/PROJECT_V1_LAB6.md). They are not startup instructions for this version.

## Architecture

```text
React pages → hooks/api client → Express routes → authorization → controllers/services → Mongoose → MongoDB
```

- `frontend/` contains React 19, Vite, React Router, controlled forms and resource hooks. `/ui/` is the current interface. The old interface remains under `/app/` for historical continuity.
- `backend/src/app.js` mounts the API and compiled React assets, including nested `/ui` routes. `GET /api` is a public connection checkpoint; business resources require authentication.
- `backend/src/data/db.js` first checks the native MongoDB driver connection, then awaits Mongoose and initializes models/indexes. The server does not listen before successful initialization.
- MongoDB stores accounts, analyst profiles, sessions, categories, incidents, comments, history, counters and settings. Public API identifiers remain numeric `id`; MongoDB internal fields do not replace the interface contract.
- Incident/history changes use transactions on a replica set. Passwords are bcrypt hashes. JWTs use a 30-minute lifetime with issuer/audience checks, current-role checks and server-side revocation.
- In accordance with SCRUM-10, the browser token is held only in JavaScript memory. Refreshing the page requires sign-in again. Tokens are not stored in localStorage/sessionStorage. Browser history/deep links are retained so the user can sign in to the requested page.

## Install and start

Use Node.js 24 and run `npm ci` from the repository root. Copy `backend/.env.example` to `backend/.env` and set the real `MONGO_URI` locally. Keep `CIRS_MODE=client`. Never expose the URI in frontend code or `VITE_*` variables.

For development, run `npm run dev:backend` and `npm run dev:frontend` in two terminals at the root, then open `http://127.0.0.1:5173/ui/`. Vite proxies `/api` to `127.0.0.1:3000` unless `CIRS_API_TARGET` is supplied. For the compiled application, run `npm run build:frontend` then `npm start` and open `http://127.0.0.1:3000/ui/`. `PORT` controls the backend port. `DB_PATH`, SQLite files and `:memory:` are not configuration options for this MongoDB version.

A clean client installation creates standard categories without demo accounts or incidents. The first local setup creates the first administrator. Later accounts are managed by an administrator. A failed automatic sign-in after successful setup must return to the sign-in flow, without attempting to create the administrator again.

## Data isolation

`npm run start:demo` is exclusively for an explicitly separate MongoDB database named `cirs_demo_*` or `cirs_test_*`. Demo initialization rejects other database names before fixture writes. Never run it using the client database. The same guard protects direct fixture/reset entry points; protecting only the reset command is insufficient.

`npm run db:reset` is a destructive fixture operation, requires explicit demo mode and an isolated eligible database, and is not a normal startup command. Tests start their own disposable replica set and never read the client `.env`.

## Roles and incident lifecycle

USER reports and follows their own incidents. ANALYST and ADMIN perform IT review; ADMIN manages accounts and categories. Every protected request checks the current account and active role, not just the original JWT. Analyst assignment targets must remain active ANALYST accounts; historical profiles are preserved but cannot be offered as active targets after demotion.

The normal flow is REPORTED → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED. Rejection follows allowed transitions. Assignment updates the incident; it does not create another report. Resolution/rejection need a public reason. CLOSED/REJECTED incidents are read-only. Internal notes are hidden from USER accounts.

Accounts are deactivated rather than deleted, preserving ownership. The last active administrator cannot be deactivated/demoted; analysts with open assignments must be reassigned first. An account editing its own role refreshes the browser's authenticated identity immediately; deactivation/password changes follow the revoked-session flow.

## List and deletion contracts

`GET /api/incidents` and `GET /api/incidents/my` return JSON arrays, preserving the existing body shape. Both accept positive integer `page` (default 1) and `pageSize` (default 20, maximum 50). Responses include `X-Total-Count`, `X-Page`, `X-Page-Size` and `X-Total-Pages`. Empty result sets have zero total pages; an out-of-range page returns an empty array. Invalid values return 400.

The IT endpoint additionally supports status/priority/category filters. `/my` always scopes to the authenticated reporter. The React list exposes Previous/Next and page size; filtering resets the page. The IT list shows reporter and assigned analyst identifiers, including Unassigned. Dashboard totals aggregate the complete relevant data rather than only the first page.

The restricted incident DELETE represents withdrawal: only a REPORTED, unassigned incident may be removed by its owner or IT. This intentionally differs from the original SDD's broad retention statement and meets the later CRUD exercise; the restriction is tested. Accounts, comments and audit history do not have unrestricted DELETE operations. Account DELETE is refused (405); deactivation uses PUT. These domain adaptations must be explained during assessment rather than presented as generic full CRUD for every entity.

## Requirement traceability

| Requirement | Implementation / evidence |
| --- | --- |
| FR-01 / SCRUM-10 | Memory-only login/logout, 30-minute revocable sessions, active/current-role checks; auth tests and browser regressions. |
| FR-02/03 | Controlled reporting, server-owned defaults, atomic history, private My Reports. |
| FR-04 | Filtered/paginated IT queue with reporter and assignee columns. |
| FR-05/06/10 | Assignment, manual priority, permitted status transitions and final-state guards. |
| FR-07/09 | Public comments, IT-only notes, actor/time/old/new history. |
| FR-08 | Accounts/categories, uniqueness, last-admin and open-assignment safeguards. |
| NFR-02/06/07 | Dated workload, three-browser and restart evidence in [ACCEPTANCE](ACCEPTANCE.md). |
| Human/organizational acceptance | Real novice test, Sprint 2 review/retro and submission receipt remain in [HUMAN_VALIDATION](HUMAN_VALIDATION.md). |

## Validation and release status

The original Lab8 delivery was merged in PR #35 at `e64ef4e002632bfb690cd755ecf6ef39c251863d`; its [CI succeeded](https://github.com/Shyber/devops-lab-nodejs/actions/runs/47136594580). Audit follow-up changes require their own passing checks and review before they can be described as merged. Exact counts belong to each run and commit. See [ACCEPTANCE](ACCEPTANCE.md).
