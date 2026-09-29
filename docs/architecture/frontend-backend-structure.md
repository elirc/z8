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
