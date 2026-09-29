# Data Flow

This file shows how actual requests move through this repo.

## Shared request pattern

Most backend flows follow the same path:

1. a page or client component triggers a request
2. a route handler parses params/body
3. auth/session code resolves the current actor
4. permission checks guard the action
5. a service applies workflow rules
6. a repository talks to Prisma
7. audit and async side effects are written
8. JSON or page data is returned

The important thing to notice is that each layer has one job.

## Flow 1: public event list

Files:

- `src/app/page.tsx`
- `src/modules/events/event.service.ts`
- `src/modules/events/event.repository.ts`

Path:

1. `src/app/page.tsx` calls `listPublicEvents()`
2. `event.service.ts` asks the repository for published/live events
3. `event.repository.ts` runs the Prisma query
4. the service maps DB results into a view model
5. `src/components/events/event-list.tsx` renders the data

Why this is useful to study:

- it is the simplest example of server component -> service -> repository

## Flow 2: attendee registration

Files:

- `src/app/events/[slug]/page.tsx`
- `src/components/events/registration-form.tsx`
- `src/app/api/events/[eventId]/registrations/route.ts`
- `src/modules/auth/session.ts`
- `src/modules/registrations/registration.schemas.ts`
- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`
- `src/modules/shared/audit.service.ts`

Path:

1. the event detail page loads event data and renders session options
2. `registration-form.tsx` collects chosen session IDs
3. the client sends `POST /api/events/:eventId/registrations`
4. the route validates params and body
5. `requireActor()` loads the signed-in attendee from the session cookie
6. `registration.service.ts` checks:
   - duplicate registration
   - registration window
   - event capacity
   - session capacity
7. the repository writes:
   - `Registration`
   - `RegistrationSession`
   - `RegistrationStatusHistory`
   - `NotificationJob`
8. audit logging records the action
9. the route returns confirmation code and status

Where juniors often get confused:

- they expect the page component to "own" the registration logic
- in this repo the page only starts the flow; the backend owns the rules

## Flow 3: staff check-in

Files:

- `src/app/staff/check-in/page.tsx`
- `src/components/dashboard/check-in-form.tsx`
- `src/app/api/staff/check-ins/route.ts`
- `src/modules/registrations/registration.service.ts`

Path:

1. staff enters or scans a code
2. the client sends `POST /api/staff/check-ins`
3. the route requires an authenticated actor
4. the registration service checks permission `checkin:write`
5. the service finds the registration by confirmation code or QR payload
6. if valid, it updates registration state to `CHECKED_IN`
7. it creates a `CheckInLog`
8. it writes an `AdminActionLog`

Why this matters:

- it shows that "check in attendee" is a workflow, not just a field update

## Flow 4: admin reporting

Files:

- `src/app/admin/page.tsx`
- `src/components/dashboard/reporting-overview.tsx`
- `src/app/api/reports/overview/route.ts`
- `src/modules/reporting/reporting.service.ts`
- `src/modules/reporting/reporting.repository.ts`

Path:

1. the admin page renders high-level event summaries on the server
2. `reporting-overview.tsx` fetches aggregate metrics with React Query
3. the reports route requires an authenticated actor
4. the reporting service checks `report:read`
5. the repository loads events, registrations, sessions, and speakers
6. the service calculates counts and rates for the dashboard

What to notice:

- the client component does not calculate the real business metrics itself
- the server owns the definitions of attendance rate and fill rate

## Flow 5: async notifications

Files:

- `src/modules/registrations/registration.service.ts`
- `src/modules/notifications/job-runner.ts`
- `src/app/api/internal/jobs/run-due/route.ts`

Path:

1. a workflow enqueues a `NotificationJob`
2. a job runner asks for due jobs
3. jobs move through `PENDING` -> `PROCESSING` -> `SENT` or `FAILED`
4. errors are recorded on the job row

Why this is better than inline email sending:

- request handlers stay focused
- side effects are observable
- retries and failures have a place to live
