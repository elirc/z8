# Event Operations Dashboard

A production-style learning project for backend-heavy product engineering.

The application models one organization managing many events with public attendee registration, internal operations tooling, staff check-in, audit/history tracking, reporting, uploads, and async workflow design. The codebase is intentionally structured to teach how stronger engineers separate concerns across:

- app routes and UI composition
- request validation
- authorization
- business workflows
- repository/database access
- audit and notification side effects
- docs and review discipline

## Current mode

This repository was built in "learning-first" mode:

- The codebase and docs are authored as if the full stack were in place.
- Dependency installation was intentionally skipped. There is no `node_modules/`, no `prisma/migrations/` folder, and no `.env.example` in the repository.
- `package.json` lists the runtime packages, but it does **not** list every tool its own scripts call: `vitest` (used by `npm test`), `prisma` (used by `db:generate` / `db:migrate`) and `tsx` (used by `db:seed`) are missing from both `package.json` and `package-lock.json`. Add them before expecting those scripts to work.
- Prisma, tests, uploads, notifications, and background jobs are represented in code and docs, but were not executed in this workspace.
- `prisma/seed.ts` does not write any rows. It prints a seed plan and one bcrypt hash of `Password123!` (lines 14-25). The demo logins pre-filled in `src/components/auth/login-form.tsx:11-12` therefore do not exist until you write a real seed.

## Intended stack

- Next.js App Router
- React + TypeScript
- Node.js
- PostgreSQL
- Prisma
- Tailwind CSS
- Zod
- React Query
- REST APIs

## Quick orientation

- [docs/architecture/README.md](docs/architecture/README.md)
- [docs/learning/README.md](docs/learning/README.md)
- [docs/ai-workflows/README.md](docs/ai-workflows/README.md)
- `astraupskill/` — a short lab on rejecting unknown session IDs at registration, with a committed `node:test` file in `tests/registration-session-selection.test.mjs` (not part of `npm test`)

## How the codebase is connected

This repo is organized so each layer has a clear responsibility and calls the next layer deliberately.

### High-level dependency direction

The intended direction is:

1. `src/app/**` pages and API routes
2. `src/components/**` for reusable UI
3. `src/modules/**` for feature logic
4. `src/lib/**` for shared infrastructure helpers
5. `prisma/schema.prisma` for the database model

The important rule is that React components should not directly own business rules, and route handlers should not directly own database-heavy workflow logic.

### What each main folder does

- `src/app`
  - Owns route segments, page entrypoints, and REST API handlers.
  - Server pages compose data and render screens.
  - API routes validate requests, load auth context, call services, and return JSON.
- `src/components`
  - Owns reusable UI pieces.
  - `layout/` holds shell-level structure like navigation.
  - `events/` holds event-facing UI like the event list and registration form.
  - `dashboard/` holds admin/staff dashboard widgets.
  - `ui/` holds lower-level primitives like cards, buttons, and badges.
- `src/modules`
  - Owns backend-oriented feature logic.
  - Each feature module contains its own schemas, repository code, service logic, and feature-specific types.
- `src/lib`
  - Owns cross-cutting infrastructure like Prisma client access, env parsing, shared utils, and the simple fetch client used by client components.
- `prisma`
  - Owns the relational source of truth: tables, enums, and relationships.
- `docs`
  - Explains architecture, study order, review thinking, and AI workflow supervision.

### How the UI connects to backend logic

#### Public homepage

- [src/app/page.tsx](src/app/page.tsx)
  - Server page for the public landing screen.
  - Calls `listPublicEvents()` from the event service.
- [src/modules/events/event.service.ts](src/modules/events/event.service.ts)
  - Converts repository results into a UI-friendly event summary shape.
- [src/modules/events/event.repository.ts](src/modules/events/event.repository.ts)
  - Performs the Prisma query to load published events and registration counts.
- [src/components/events/event-list.tsx](src/components/events/event-list.tsx)
  - Renders the returned event summaries.

That flow is:

`page.tsx` -> `event.service.ts` -> `event.repository.ts` -> Prisma/database

#### Event detail and attendee registration

- [src/app/events/[slug]/page.tsx](src/app/events/[slug]/page.tsx)
  - Loads one event by slug and renders sessions, speakers, and the registration UI.
- [src/components/events/registration-form.tsx](src/components/events/registration-form.tsx)
  - Client component that owns checkbox state and submits the registration request.
- [src/app/api/events/[eventId]/registrations/route.ts](src/app/api/events/[eventId]/registrations/route.ts)
  - API boundary for attendee registration.
  - Requires auth.
  - Validates request body with Zod.
  - Calls the registration service.
- [src/modules/registrations/registration.service.ts](src/modules/registrations/registration.service.ts)
  - Checks capacity, registration window, duplicate registration prevention, waitlist behavior, notification enqueueing, and audit side effects.
- [src/modules/registrations/registration.repository.ts](src/modules/registrations/registration.repository.ts)
  - Reads event/session state and writes registration rows, status history, session selections, and queued notification jobs.

That flow is:

`event detail page` -> `registration-form.tsx` -> `POST /api/events/:eventId/registrations` -> `registration.service.ts` -> `registration.repository.ts` -> Prisma/database

#### Admin dashboard

- [src/app/admin/page.tsx](src/app/admin/page.tsx)
  - Server page that loads the logged-in actor and requests internal event summaries.
- [src/modules/auth/session.ts](src/modules/auth/session.ts)
  - Resolves the session cookie into a typed actor context.
- [src/modules/events/event.service.ts](src/modules/events/event.service.ts)
  - Applies permission checks and returns admin-facing event metrics.
- [src/components/dashboard/reporting-overview.tsx](src/components/dashboard/reporting-overview.tsx)
  - Client component that fetches reporting aggregates through React Query.
- [src/app/api/reports/overview/route.ts](src/app/api/reports/overview/route.ts)
  - Protected reporting endpoint.
- [src/modules/reporting/reporting.service.ts](src/modules/reporting/reporting.service.ts)
  - Converts raw event/registration/session data into dashboard-oriented analytics.

That flow is:

`admin/page.tsx` -> `getSessionContext()` -> feature service(s) -> repository -> Prisma/database

and for reporting:

`reporting-overview.tsx` -> `GET /api/reports/overview` -> `reporting.service.ts` -> `reporting.repository.ts`

#### Staff check-in

- [src/app/staff/check-in/page.tsx](src/app/staff/check-in/page.tsx)
  - Renders the mobile-friendly check-in screen.
- [src/components/dashboard/check-in-form.tsx](src/components/dashboard/check-in-form.tsx)
  - Client component for code entry and mutation state.
- [src/app/api/staff/check-ins/route.ts](src/app/api/staff/check-ins/route.ts)
  - Protected route for onsite check-ins.
- [src/modules/registrations/registration.service.ts](src/modules/registrations/registration.service.ts)
  - Validates registration status, updates attendee state to `CHECKED_IN`, writes a `CheckInLog`, and records audit history.

This is a good example of where a junior engineer might try to put logic in the UI, while a stronger engineer keeps the workflow on the server because the server is the real enforcement point.

### How auth and permissions are connected

- [src/modules/auth/auth.schemas.ts](src/modules/auth/auth.schemas.ts)
  - Input schemas for auth-related payloads.
- [src/modules/auth/auth.service.ts](src/modules/auth/auth.service.ts)
  - Handles login/logout behavior.
- [src/modules/auth/auth.repository.ts](src/modules/auth/auth.repository.ts)
  - Reads users and sessions from the database.
- [src/modules/auth/session.ts](src/modules/auth/session.ts)
  - Creates opaque session tokens, stores a salted SHA-256 hash of each one in `UserSession`, sets the raw token as an httpOnly cookie, and resolves current sessions.
- [src/modules/auth/permissions.ts](src/modules/auth/permissions.ts)
  - Maps roles to explicit permissions and is the main review surface for RBAC.

The usual server-side path is:

1. Route handler calls `requireActor()`.
2. `requireActor()` resolves the session cookie into an actor.
3. Feature service calls `assertPermission(actor, "...")`.
4. Only then does business logic proceed.

One exception: `src/app/api/uploads/presign/route.ts:16` calls `assertPermission` in the route itself because there is no upload service with workflow logic. Another: the job-runner route (`src/app/api/internal/jobs/run-due/route.ts:7-11`) uses no session at all; it compares the `x-job-runner-secret` header with `env.JOB_RUNNER_SECRET`.

That separation matters because authentication answers "who is this?" while authorization answers "what are they allowed to do?"

### How validation is connected

Validation lives at the edge of the system rather than being scattered through React files.

- Feature input schemas live next to the feature:
  - [src/modules/events/event.schemas.ts](src/modules/events/event.schemas.ts)
  - [src/modules/registrations/registration.schemas.ts](src/modules/registrations/registration.schemas.ts)
  - [src/modules/auth/auth.schemas.ts](src/modules/auth/auth.schemas.ts)
- Shared helpers for parsing and returning API responses live in:
  - [src/modules/shared/http.ts](src/modules/shared/http.ts)

The pattern is:

`route.ts` -> `parseJsonBody()` / `parseRouteParams()` -> service

That keeps services focused on domain rules instead of HTTP parsing noise.

### How services and repositories are connected

The general rule is:

- Service layer = workflow rules, permission enforcement, orchestration, side effects
- Repository layer = Prisma queries and writes

Examples:

- [src/modules/events/event.service.ts](src/modules/events/event.service.ts)
  - Knows when an admin may create an event or session.
- [src/modules/events/event.repository.ts](src/modules/events/event.repository.ts)
  - Knows how to read and write event rows in Prisma.
- [src/modules/registrations/registration.service.ts](src/modules/registrations/registration.service.ts)
  - Knows registration status rules, waitlist behavior, check-in rules, and audit/notification triggers.
- [src/modules/registrations/registration.repository.ts](src/modules/registrations/registration.repository.ts)
  - Knows how to persist those decisions.

This is one of the main mid-level engineering habits this repo is trying to teach. A junior engineer often writes "controller + db query + business rule + response mapping" all in one file. A stronger engineer separates these so each file has a stable reason to change.

### How audit and async workflows are connected

- [src/modules/shared/audit.service.ts](src/modules/shared/audit.service.ts)
  - Writes admin action history.
- [src/modules/notifications/notification.service.ts](src/modules/notifications/notification.service.ts)
  - Documents the notification workflow catalog.
- [src/modules/notifications/job-runner.ts](src/modules/notifications/job-runner.ts)
  - Models a background worker processing queued jobs.
- [src/app/api/internal/jobs/run-due/route.ts](src/app/api/internal/jobs/run-due/route.ts)
  - Models an internal trigger for due notification jobs.

The important design idea is that operational side effects should be visible and traceable. Stronger systems do not hide email sending or audit writes inside random UI event handlers.

### How the database schema connects to the code

- [prisma/schema.prisma](prisma/schema.prisma)
  - Defines the durable system model.
- `Event`, `EventSession`, `Registration`, `RegistrationStatusHistory`, `CheckInLog`, `AdminActionLog`, and `NotificationJob` map directly to the workflows in the services.

Examples:

- `Registration.status` is used by the registration and check-in services.
- `RegistrationStatusHistory` exists because current state alone is not enough for operations.
- `CheckInLog` exists because "checked in" is not just a boolean; it is an operational event with actor, scope, and timestamp.
- `NotificationJob` exists because sending reminders and confirmations should be queueable and observable.

### How state is split across server and client

- Database state
  - Events, sessions, registrations, audit records, tasks, incidents, uploads, jobs.
- Server-rendered page state
  - Initial page data loaded directly in server components.
- React Query state
  - Cached API responses and mutation lifecycle in client components.
- Local component state
  - Form fields, checkbox selections, and transient input state.

The intended rule is that durable business state belongs on the server, not inside client components.

### If you want to trace one complete request

The best files to read in order are:

1. [src/app/api/events/[eventId]/registrations/route.ts](src/app/api/events/[eventId]/registrations/route.ts)
2. [src/modules/registrations/registration.schemas.ts](src/modules/registrations/registration.schemas.ts)
3. [src/modules/auth/session.ts](src/modules/auth/session.ts)
4. [src/modules/auth/permissions.ts](src/modules/auth/permissions.ts)
5. [src/modules/registrations/registration.service.ts](src/modules/registrations/registration.service.ts)
6. [src/modules/registrations/registration.repository.ts](src/modules/registrations/registration.repository.ts)
7. [prisma/schema.prisma](prisma/schema.prisma)

That single path teaches most of the codebase philosophy:

- validate at the edge
- authenticate and authorize before work
- keep workflows in services
- keep queries in repositories
- persist history and side effects explicitly
- model the domain in the database, not only in UI state

## What would normally be installed

Runtime:

- `@prisma/client`
- `@tanstack/react-query`
- `bcryptjs`
- `clsx`
- `date-fns`
- `lucide-react`
- `qrcode`
- `tailwind-merge`
- `zod`

`qrcode` is declared in `package.json` but nothing under `src/` imports it today; the "QR payload" is a plain string (`${event.slug}:${confirmationCode}`, `registration.service.ts:127`).

Dev tools the scripts need but that are **not** in `package.json` yet:

- `prisma`
- `tsx`
- `vitest`
- `@types/qrcode` (only once `qrcode` is actually used)

## What to do if you want to run it later

1. Add the missing dev tools (`npm install -D prisma tsx vitest`), then `npm install`.
2. Start PostgreSQL with `docker compose up -d` (Postgres 16 on port 5432, database `event_ops_dashboard`, user/password `postgres`/`postgres`, see `docker-compose.yml`).
3. Create `.env` by hand. There is no `.env.example`; the variables read by `src/lib/env.ts:3-19` are `DATABASE_URL`, `APP_URL`, `JOB_RUNNER_SECRET`, `SESSION_COOKIE_NAME`, `SESSION_SECRET` and `UPLOADS_BASE_URL`. A matching URL is `postgresql://postgres:postgres@localhost:5432/event_ops_dashboard`.
4. Run `npm run db:generate`.
5. Run `npm run db:migrate` (this creates the first migration; none is committed).
6. Write real inserts into `prisma/seed.ts`, then run `npm run db:seed`.
7. Run `npm run dev`.

Unverified caution: `package.json` pins `@prisma/client` at `^7.6.0`, while `prisma/schema.prisma:5-8` still declares `url = env("DATABASE_URL")` in the datasource block. Prisma 7 changed where connection settings live, so check the installed Prisma version's docs before step 4. Nothing in this repo has been run against Prisma.

Every value in `src/lib/env.ts` has a default except `DATABASE_URL`. That means a deployment that forgets `JOB_RUNNER_SECRET` or `SESSION_SECRET` still boots, using the public strings `development-job-secret` (line 6) and `development-secret` (line 8). See `docs/architecture/future-risks.md`.

## Verified findings at a glance

These were confirmed by reading the code; nothing in this repository has been executed, and earlier wording that described scratch `node --test` runs has been removed because those scratch files were never committed and cannot be re-checked. Each is explained in detail with a fix in [docs/architecture/future-risks.md](docs/architecture/future-risks.md).

| Finding | Where |
| --- | --- |
| Status override trusts the client-supplied `currentStatus`, so the transition table can be bypassed | `registration.service.ts:167-176`, `registration.schemas.ts:7-11` |
| Capacity check and insert are separate, non-transactional steps, so two requests can both take the last seat | `registration.service.ts:82-129` |
| Any logged-in role can read the "admin" event dashboard, because it only checks `event:read`, which every role has | `event.service.ts:164-165`, `permissions.ts:8-9` |
| Draft events are returned by the public detail route and page | `event.repository.ts:27-30`, `api/events/[eventId]/route.ts:11` |
| Malformed JSON on login returns 500, not 400 | `api/auth/login/route.ts:9-11` |
| Unique-constraint races (duplicate registration, duplicate slug) surface as 500 | `shared/http.ts:46-58` |
| Repeated check-in scans succeed and append another `CheckInLog` each time | `registration.service.ts:214-231` |
| Admin override to `CHECKED_IN` never sets `checkedInAt`, so reports miss it | `registration.service.ts:170-176`, `reporting.service.ts:31` |
| Job runner secret falls back to a public default when the env var is unset | `lib/env.ts:6`, `api/internal/jobs/run-due/route.ts:9` |
| Upload plan accepts any file name, including `../`, with no type or size checks | `uploads/upload.service.ts:7-8` |
| `registration:approve`, `registration:read:all` and `speaker:write` are granted but never checked; `createStaffTask` / `createIncident` are never called | `permissions.ts`, `operations.service.ts` |

Checks that came back clean: there is no header-trusting auth (identity only comes from the session cookie, `session.ts:74-95`); a request with no `x-job-runner-secret` header is rejected (`null !== string`); `parseJsonBody` turns Zod failures and bad JSON into 400 (`shared/http.ts:19-24`); the session cookie holds a random 32-byte token and only its salted SHA-256 hash is stored (`session.ts:13-21`, `39-54`).

## Learning goals

This repo is optimized to help a junior engineer grow into stronger backend-oriented full-stack habits:

- modeling domain complexity before writing UI
- keeping business logic out of React components
- making auth and permissions explicit
- designing status transitions and audit trails carefully
- using services and repositories where they clarify responsibilities
- documenting architecture decisions and reviewer concerns
