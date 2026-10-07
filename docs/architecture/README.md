# Architecture Overview

This folder explains how the Event Operations Dashboard is put together in code, not just in theory.

If you are new to the repo, read these files in this order:

1. `README.md` (this file; the repository root `README.md` is the wider orientation)
2. `domain-model.md`
3. `data-flow.md`
4. `auth-permissions.md`
5. `frontend-backend-structure.md`
6. `database-design.md`
7. `major-decisions.md`
8. `testing-strategy.md`
9. `future-risks.md`

`future-risks.md` holds the verified defects (with file:line references and fixes). Read it last, after you know the normal path well enough to see why each defect matters.

## The short version

This is a modular monolith built inside one Next.js app.

That means:

- one app deployment
- one PostgreSQL database
- one Prisma schema
- one auth/session system
- one codebase with clear internal boundaries

The code is still split into layers so features stay reviewable:

- `src/app/**`
  - page entrypoints and REST route handlers
- `src/components/**`
  - reusable UI components
- `src/modules/**`
  - backend-oriented feature logic
- `src/lib/**`
  - shared infrastructure helpers
- `prisma/schema.prisma`
  - database model

## The most important rule in this codebase

Business rules should not live in React components.

The intended flow is:

1. A page or client component triggers a request.
2. A route handler validates input and loads auth context.
3. A service enforces workflow rules.
4. A repository talks to Prisma.
5. Audit/history and async side effects are recorded explicitly.

You can see that pattern in the attendee registration flow:

- `src/app/events/[slug]/page.tsx`
- `src/components/events/registration-form.tsx`
- `src/app/api/events/[eventId]/registrations/route.ts`
- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`
- `prisma/schema.prisma`

## What is fully represented versus partially represented

Represented in code:

- public event browsing
- event detail pages
- attendee registration workflow
- session selection and capacity decisions
- custom session auth
- explicit RBAC
- admin dashboard summaries
- reporting endpoints
- staff check-in workflow
- upload planning endpoint
- notification job design
- audit and history tables
- light tests around rules and workflow logic

Partially represented or intentionally incomplete:

- full CRUD screens for every operational table
- real file/object storage integration
- real background worker deployment
- real email/SMS delivery
- true transactional contention handling for hot capacity updates
- full e2e browser test coverage

That split is intentional. The repo is trying to teach structure and reasoning first.

## Inventory, checked against the code

The table below is what actually exists, so you can tell "designed" from "wired".

| Area | Wired to a route or page | Present but unused |
| --- | --- | --- |
| Auth | `POST /api/auth/login`, `POST /api/auth/logout`, `session.ts` cookie resolution | none |
| Events | `GET /api/events`, `GET /api/events/[eventId]`, `GET`/`POST /api/admin/events`, `POST /api/admin/events/[eventId]/sessions` | `createEventSchema` has no cross-field checks (`endsAt` after `startsAt` is never enforced) |
| Registrations | `POST /api/events/[eventId]/registrations`, `POST /api/admin/registrations/[registrationId]/status`, `POST /api/staff/check-ins`, `/my/registrations/[registrationId]` page | none |
| Reporting | `GET /api/reports/overview` | `speakerSessionSummary` and `checkInCounts` are computed but `reporting-overview.tsx` never renders them |
| Operations | none | `createStaffTask`, `createIncident` (`operations.service.ts`) have no caller |
| Notifications | `POST /api/internal/jobs/run-due` | `notificationWorkflowCatalog` (`notification.service.ts:12`) has no caller |
| Uploads | `POST /api/uploads/presign` (mock URL only) | `UploadAsset` rows are never written |
| Data | `prisma/schema.prisma` | `AttendeeNote`, `StaffTask.dueAt`, `Registration.staffNotes`, `RegistrationStatusHistory.fromStatus` are never written |

There is no `middleware.ts`. Every protected route resolves the session inside its own handler, and pages call `getSessionContext()` directly.

## The layer rule, with one real example per layer

| Layer | Example | What it does there |
| --- | --- | --- |
| Page | `src/app/events/[slug]/page.tsx:16` | calls `getPublicEventDetailBySlug(slug)` directly (server component) |
| Client component | `src/components/events/registration-form.tsx:19-26` | posts `{ sessionIds }` through `apiClient` |
| Route | `src/app/api/events/[eventId]/registrations/route.ts:17-23` | `requireActor()`, parse params, parse body, call the service |
| Service | `src/modules/registrations/registration.service.ts:73-156` | permission, duplicate check, window check, capacity decision, writes, audit |
| Repository | `src/modules/registrations/registration.repository.ts:40-71` | one nested Prisma `create` for registration + sessions + first history row |
| Shared | `src/modules/shared/http.ts:46-58` | maps `AppError` to its status code, everything else to 500 |

If you want one sentence to remember: routes translate HTTP, services decide, repositories persist, and `AppError` is the only way a service chooses an HTTP status.
