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
- Dependency installation was intentionally skipped.
- `package.json` lists the packages that would normally be installed.
- Prisma, tests, uploads, notifications, and background jobs are represented in code and docs, but were not executed in this workspace.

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

- [src/app/page.tsx](/c:/Users/Owner/Desktop/z8/src/app/page.tsx)
  - Server page for the public landing screen.
  - Calls `listPublicEvents()` from the event service.
- [src/modules/events/event.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/events/event.service.ts)
  - Converts repository results into a UI-friendly event summary shape.
- [src/modules/events/event.repository.ts](/c:/Users/Owner/Desktop/z8/src/modules/events/event.repository.ts)
  - Performs the Prisma query to load published events and registration counts.
- [src/components/events/event-list.tsx](/c:/Users/Owner/Desktop/z8/src/components/events/event-list.tsx)
  - Renders the returned event summaries.

That flow is:

`page.tsx` -> `event.service.ts` -> `event.repository.ts` -> Prisma/database

#### Event detail and attendee registration

- [src/app/events/[slug]/page.tsx](/c:/Users/Owner/Desktop/z8/src/app/events/[slug]/page.tsx)
  - Loads one event by slug and renders sessions, speakers, and the registration UI.
- [src/components/events/registration-form.tsx](/c:/Users/Owner/Desktop/z8/src/components/events/registration-form.tsx)
  - Client component that owns checkbox state and submits the registration request.
- [src/app/api/events/[eventId]/registrations/route.ts](/c:/Users/Owner/Desktop/z8/src/app/api/events/[eventId]/registrations/route.ts)
  - API boundary for attendee registration.
  - Requires auth.
  - Validates request body with Zod.
  - Calls the registration service.
- [src/modules/registrations/registration.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.service.ts)
  - Checks capacity, registration window, duplicate registration prevention, waitlist behavior, notification enqueueing, and audit side effects.
- [src/modules/registrations/registration.repository.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.repository.ts)
  - Reads event/session state and writes registration rows, status history, session selections, and queued notification jobs.

That flow is:

`event detail page` -> `registration-form.tsx` -> `POST /api/events/:eventId/registrations` -> `registration.service.ts` -> `registration.repository.ts` -> Prisma/database

#### Admin dashboard

- [src/app/admin/page.tsx](/c:/Users/Owner/Desktop/z8/src/app/admin/page.tsx)
  - Server page that loads the logged-in actor and requests internal event summaries.
- [src/modules/auth/session.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/session.ts)
  - Resolves the session cookie into a typed actor context.
- [src/modules/events/event.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/events/event.service.ts)
  - Applies permission checks and returns admin-facing event metrics.
- [src/components/dashboard/reporting-overview.tsx](/c:/Users/Owner/Desktop/z8/src/components/dashboard/reporting-overview.tsx)
  - Client component that fetches reporting aggregates through React Query.
- [src/app/api/reports/overview/route.ts](/c:/Users/Owner/Desktop/z8/src/app/api/reports/overview/route.ts)
  - Protected reporting endpoint.
- [src/modules/reporting/reporting.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/reporting/reporting.service.ts)
  - Converts raw event/registration/session data into dashboard-oriented analytics.

That flow is:

`admin/page.tsx` -> `getSessionContext()` -> feature service(s) -> repository -> Prisma/database

and for reporting:

`reporting-overview.tsx` -> `GET /api/reports/overview` -> `reporting.service.ts` -> `reporting.repository.ts`

#### Staff check-in

- [src/app/staff/check-in/page.tsx](/c:/Users/Owner/Desktop/z8/src/app/staff/check-in/page.tsx)
  - Renders the mobile-friendly check-in screen.
- [src/components/dashboard/check-in-form.tsx](/c:/Users/Owner/Desktop/z8/src/components/dashboard/check-in-form.tsx)
  - Client component for code entry and mutation state.
- [src/app/api/staff/check-ins/route.ts](/c:/Users/Owner/Desktop/z8/src/app/api/staff/check-ins/route.ts)
  - Protected route for onsite check-ins.
- [src/modules/registrations/registration.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.service.ts)
  - Validates registration status, updates attendee state to `CHECKED_IN`, writes a `CheckInLog`, and records audit history.

This is a good example of where a junior engineer might try to put logic in the UI, while a stronger engineer keeps the workflow on the server because the server is the real enforcement point.

### How auth and permissions are connected

- [src/modules/auth/auth.schemas.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/auth.schemas.ts)
  - Input schemas for auth-related payloads.
- [src/modules/auth/auth.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/auth.service.ts)
  - Handles login/logout behavior.
- [src/modules/auth/auth.repository.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/auth.repository.ts)
  - Reads users and sessions from the database.
- [src/modules/auth/session.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/session.ts)
  - Creates opaque session tokens, stores them in the DB, sets cookies, and resolves current sessions.
- [src/modules/auth/permissions.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/permissions.ts)
  - Maps roles to explicit permissions and is the main review surface for RBAC.

The usual server-side path is:

1. Route handler calls `requireActor()`.
2. `requireActor()` resolves the session cookie into an actor.
3. Feature service calls `assertPermission(actor, "...")`.
4. Only then does business logic proceed.

That separation matters because authentication answers "who is this?" while authorization answers "what are they allowed to do?"

### How validation is connected

Validation lives at the edge of the system rather than being scattered through React files.

- Feature input schemas live next to the feature:
  - [src/modules/events/event.schemas.ts](/c:/Users/Owner/Desktop/z8/src/modules/events/event.schemas.ts)
  - [src/modules/registrations/registration.schemas.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.schemas.ts)
  - [src/modules/auth/auth.schemas.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/auth.schemas.ts)
- Shared helpers for parsing and returning API responses live in:
  - [src/modules/shared/http.ts](/c:/Users/Owner/Desktop/z8/src/modules/shared/http.ts)

The pattern is:

`route.ts` -> `parseJsonBody()` / `parseRouteParams()` -> service

That keeps services focused on domain rules instead of HTTP parsing noise.

### How services and repositories are connected

The general rule is:

- Service layer = workflow rules, permission enforcement, orchestration, side effects
- Repository layer = Prisma queries and writes

Examples:

- [src/modules/events/event.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/events/event.service.ts)
  - Knows when an admin may create an event or session.
- [src/modules/events/event.repository.ts](/c:/Users/Owner/Desktop/z8/src/modules/events/event.repository.ts)
  - Knows how to read and write event rows in Prisma.
- [src/modules/registrations/registration.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.service.ts)
  - Knows registration status rules, waitlist behavior, check-in rules, and audit/notification triggers.
- [src/modules/registrations/registration.repository.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.repository.ts)
  - Knows how to persist those decisions.

This is one of the main mid-level engineering habits this repo is trying to teach. A junior engineer often writes "controller + db query + business rule + response mapping" all in one file. A stronger engineer separates these so each file has a stable reason to change.

### How audit and async workflows are connected

- [src/modules/shared/audit.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/shared/audit.service.ts)
  - Writes admin action history.
- [src/modules/notifications/notification.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/notifications/notification.service.ts)
  - Documents the notification workflow catalog.
- [src/modules/notifications/job-runner.ts](/c:/Users/Owner/Desktop/z8/src/modules/notifications/job-runner.ts)
  - Models a background worker processing queued jobs.
- [src/app/api/internal/jobs/run-due/route.ts](/c:/Users/Owner/Desktop/z8/src/app/api/internal/jobs/run-due/route.ts)
  - Models an internal trigger for due notification jobs.

The important design idea is that operational side effects should be visible and traceable. Stronger systems do not hide email sending or audit writes inside random UI event handlers.

### How the database schema connects to the code

- [prisma/schema.prisma](/c:/Users/Owner/Desktop/z8/prisma/schema.prisma)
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

1. [src/app/api/events/[eventId]/registrations/route.ts](/c:/Users/Owner/Desktop/z8/src/app/api/events/[eventId]/registrations/route.ts)
2. [src/modules/registrations/registration.schemas.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.schemas.ts)
3. [src/modules/auth/session.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/session.ts)
4. [src/modules/auth/permissions.ts](/c:/Users/Owner/Desktop/z8/src/modules/auth/permissions.ts)
5. [src/modules/registrations/registration.service.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.service.ts)
6. [src/modules/registrations/registration.repository.ts](/c:/Users/Owner/Desktop/z8/src/modules/registrations/registration.repository.ts)
7. [prisma/schema.prisma](/c:/Users/Owner/Desktop/z8/prisma/schema.prisma)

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

Dev tools:

- `prisma`
- `tsx`
- `vitest`
- `@types/qrcode`

## What to do if you want to run it later

1. Install dependencies with `npm install`.
2. Start PostgreSQL with `docker compose up -d`.
3. Copy `.env.example` to `.env`.
4. Run `npm run db:generate`.
5. Run `npm run db:migrate`.
6. Run `npm run db:seed`.
7. Run `npm run dev`.

## Learning goals

This repo is optimized to help a junior engineer grow into stronger backend-oriented full-stack habits:

- modeling domain complexity before writing UI
- keeping business logic out of React components
- making auth and permissions explicit
- designing status transitions and audit trails carefully
- using services and repositories where they clarify responsibilities
- documenting architecture decisions and reviewer concerns
