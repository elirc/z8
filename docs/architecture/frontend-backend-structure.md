# Frontend / Backend Structure

This file explains which parts of the codebase are frontend concerns, which are backend concerns, and where they meet.

## Frontend structure

### `src/app/**`

This folder contains the route-level entrypoints.

Important pages in this repo:

- `src/app/page.tsx`
  - public landing page
- `src/app/events/[slug]/page.tsx`
  - public event detail page
- `src/app/login/page.tsx`
  - login screen
- `src/app/admin/page.tsx`
  - internal admin dashboard
- `src/app/staff/check-in/page.tsx`
  - mobile-friendly staff check-in page
- `src/app/my/registrations/[registrationId]/page.tsx`
  - attendee self-service registration detail page

What pages should own:

- layout composition
- choosing which data to load
- deciding which components to render

What pages should not own:

- permission rules
- registration workflow logic
- Prisma queries

### `src/components/**`

This folder contains reusable UI.

Important groups:

- `layout/`
  - shell-level structure like nav and page frame
- `events/`
  - public event list and registration UI
- `dashboard/`
  - admin/staff data widgets and forms
- `auth/`
  - login form behavior
- `ui/`
  - low-level visual primitives

Good examples:

- `src/components/events/registration-form.tsx`
  - owns checkbox selection and mutation state
  - does not decide whether registration is allowed
- `src/components/dashboard/check-in-form.tsx`
  - owns input state and mutation state
  - does not decide whether a registration may be checked in

## Backend structure

### `src/app/api/**`

This is the HTTP edge of the backend.

Important routes:

- `src/app/api/auth/login/route.ts`
- `src/app/api/events/[eventId]/registrations/route.ts`
- `src/app/api/admin/events/route.ts`
- `src/app/api/admin/registrations/[registrationId]/status/route.ts`
- `src/app/api/staff/check-ins/route.ts`
- `src/app/api/reports/overview/route.ts`

Complete route table (all 12 `route.ts` files in the repo):

| Method and path | File | Auth | Permission | Service |
| --- | --- | --- | --- | --- |
| `POST /api/auth/login` | `api/auth/login/route.ts` | none | none | `loginWithPassword` |
| `POST /api/auth/logout` | `api/auth/logout/route.ts` | optional | none | `logoutCurrentSession` |
| `GET /api/events` | `api/events/route.ts` | none | none | `listPublicEvents` |
| `GET /api/events/[eventId]` | `api/events/[eventId]/route.ts` | none | none | `getPublicEventDetail` (returns drafts too) |
| `POST /api/events/[eventId]/registrations` | `api/events/[eventId]/registrations/route.ts` | `requireActor` | `registration:create` | `createRegistration` |
| `GET /api/admin/events` | `api/admin/events/route.ts` | `requireActor` | `event:read` | `getAdminEventDashboard` |
| `POST /api/admin/events` | same file | `requireActor` | `event:write` | `createEvent` |
| `POST /api/admin/events/[eventId]/sessions` | `api/admin/events/[eventId]/sessions/route.ts` | `requireActor` | `session:write` | `createEventSession` |
| `POST /api/admin/registrations/[registrationId]/status` | `api/admin/registrations/[registrationId]/status/route.ts` | `requireActor` | `registration:override` | `updateRegistrationStatus` |
| `POST /api/staff/check-ins` | `api/staff/check-ins/route.ts` | `requireActor` | `checkin:write` | `checkInAttendee` |
| `GET /api/reports/overview` | `api/reports/overview/route.ts` | `requireActor` | `report:read` | `getOverviewReport` |
| `POST /api/uploads/presign` | `api/uploads/presign/route.ts` | `requireActor` | `upload:write` (in the route) | `buildMockUploadPlan` |
| `POST /api/internal/jobs/run-due` | `api/internal/jobs/run-due/route.ts` | `x-job-runner-secret` header | none | `processDueNotificationJobs` |

(That is 13 rows because `api/admin/events/route.ts` exports both `GET` and `POST`.)

What route handlers should own:

- request parsing
- request validation
- auth/session loading
- calling the correct service
- formatting the response

What route handlers should not own:

- detailed workflow rules
- large Prisma query blocks
- audit behavior scattered inline

### `src/modules/**`

This is where most backend learning value lives.

Feature groups:

- `auth/`
  - login, session resolution, permissions
- `events/`
  - event queries and admin event/session creation
- `registrations/`
  - core attendee workflow logic
- `reporting/`
  - dashboard aggregation logic
- `operations/`
  - tasks and incidents
- `notifications/`
  - notification catalog and job runner
- `uploads/`
  - upload planning logic
- `shared/`
  - audit and shared HTTP helpers

### `src/lib/**`

Shared infrastructure:

- `db.ts`
  - Prisma client setup
- `env.ts`
  - environment parsing
- `api-client.ts`
  - simple fetch wrapper used by client components
- `utils.ts`
  - shared helpers

## Where frontend and backend meet

There are two main patterns in this repo.

### Pattern 1: server page calls a service directly

Example:

- `src/app/page.tsx` -> `src/modules/events/event.service.ts`

Use this when:

- the page is server-rendered
- the data is needed immediately to render HTML

### Pattern 2: client component calls an API route

Examples:

- `registration-form.tsx` -> `POST /api/events/:eventId/registrations`
- `check-in-form.tsx` -> `POST /api/staff/check-ins`
- `reporting-overview.tsx` -> `GET /api/reports/overview`

Use this when:

- a client interaction triggers a mutation
- React Query should manage fetching state
- the UI needs loading/error states after initial render

## State ownership

### Database state

Lives in PostgreSQL/Prisma:

- events
- sessions
- registrations
- check-ins
- tasks
- incidents
- assets
- notification jobs
- audit history

### React Query state

Lives in client memory:

- report responses
- mutation loading/error/success state
- check-in submission results

### Local React state

Lives inside components:

- selected session checkboxes
- form inputs
- typed check-in code

The intended lesson is simple:

- durable business state belongs on the server
- transient interaction state belongs in the client

## Where the UI and the server disagree today

Verified by reading the components next to the services they call:

- **Pages swallow errors.** `src/app/page.tsx:10`, `src/app/admin/page.tsx:21` and `src/app/my/registrations/[registrationId]/page.tsx:25` all end in `.catch(() => [])`, and `src/app/events/[slug]/page.tsx:16` ends in `.catch(() => null)` followed by `notFound()`. A database outage looks like "no events", "no admin events" or a 404. That is friendly for a learning repo with no database, but it hides real failures in production. The empty-state copy in `event-list.tsx:15-17` and `admin/page.tsx:40-42` even says so.
- **The admin page does not check the role.** `admin/page.tsx:9-19` only checks that a session exists. Because the service only needs `event:read` (every role has it), an attendee sees the event cards; only the reporting card errors.
- **The login form redirects everyone to `/admin`** (`login-form.tsx:20-22`), including attendees, and pre-fills `admin@northstar.events` / `Password123!` (lines 11-12).
- **The check-in form only sends `{ eventId, code }`** (`check-in-form.tsx:20`). The service supports `sessionId` but the UI has no field for it, and staff type a raw event ID by hand.
- **The registration form has no sign-in handling.** An anonymous visitor gets the 401 message `"Authentication required"` from `apiClient` (`api-client.ts:18-21`) with no link to `/login`.
- **The "my registration" page loads every registration** for the user and filters in memory (`my/registrations/[registrationId]/page.tsx:25-26`). It is correct (it can only find the user's own rows, so there is no IDOR), but it fetches more than it shows.
- **Nothing links to `/my/registrations/...`.** The registration form shows the confirmation code but not the registration ID or a link.
- **`apiClient` always sends `Content-Type: application/json`** (`api-client.ts:12-15`), which is why the login route's form-data branch is only reachable from non-JS clients.

## Exercises

1. Goal: list every place a page calls a service directly instead of an API route. **Check:** you find four (`page.tsx`, `events/[slug]/page.tsx`, `admin/page.tsx`, `my/registrations/[registrationId]/page.tsx`) and can say why server components do not need the API route.
2. Goal: make the admin page internal-only without touching `permissions.ts`. **Check:** the page compares `session.actor.role` and renders the sign-in card for attendees. Then explain why this is weaker than fixing the service permission.
3. Goal: surface real errors on the home page. **Check:** the `catch` distinguishes "no database configured" from other failures and logs the latter.
4. Goal: add an optional session field to the check-in form. **Check:** the request body includes `sessionId` only when the field is filled, and the resulting `CheckInLog.scope` is `SESSION`.
