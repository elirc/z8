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
4. `requireActor()` loads the signed-in attendee from the session cookie (this happens first, before any parsing)
5. the route validates params and body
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

The same trace with line numbers:

| # | File:line | What happens |
| --- | --- | --- |
| 1 | `src/app/events/[slug]/page.tsx:16-20` | loads the event by slug; any error (including a DB outage) becomes `notFound()` |
| 2 | `src/components/events/registration-form.tsx:17-27` | checkbox state, then `POST` with `{ sessionIds }` |
| 3 | `src/app/api/events/[eventId]/registrations/route.ts:17` | `requireActor()`; no cookie means 401 |
| 4 | same file `:18-19` | `parseRouteParams`, then `parseJsonBody(createRegistrationSchema)`; at most 5 session IDs (`registration.schemas.ts:3-5`) |
| 5 | `registration.service.ts:80` | `assertPermission(actor, "registration:create")` |
| 6 | `:82-85` | loads the event and any existing registration in parallel |
| 7 | `:87-93` | 404 if no event, 409 if already registered |
| 8 | `:95-98` | 422 if `now` is outside `[registrationOpenAt, registrationCloseAt]`; both ends inclusive |
| 9 | `:100-111` | builds a `Set` of the requested IDs (so duplicates collapse), keeps this event's sessions whose ID is in the set, and throws 422 "One or more requested sessions were not found" when the counts differ (lines 109-111) |
| 10 | `:113-119` | `decideRegistration` (lines 43-66) picks `CONFIRMED` or `WAITLISTED` and a status per session |
| 11 | `:121-129` | `EVT-` plus 6 random base-36 characters; QR payload is `slug:code` |
| 12 | `registration.repository.ts:40-71` | one nested `create`: registration, session rows, first history row (no `fromStatus`) |
| 13 | `registration.service.ts:131-144` | enqueues a job with `runAt: now`; type is `WAITLIST_PROMOTION` for waitlisted, otherwise `REGISTRATION_CONFIRMATION` |
| 14 | `:146-153` | `AdminActionLog` row |
| 15 | `route.ts:25-32` | 201 with `registrationId`, `confirmationCode`, `status` |

Three things that trace shows that the bullet list hides:

- Steps 6 to 12 are separate database calls with no transaction. The capacity count read at step 6 can be stale by step 12, so two concurrent requests can both confirm the last seat. `testing-strategy.md` describes a dependency-free test that would reproduce this race.
- Steps 12, 13 and 14 are also separate. If step 13 fails, the registration exists but no notification is queued and no audit row is written, and the client sees a 500.
- The job type for a waitlisted registration is `WAITLIST_PROMOTION` (line 136), but nothing was promoted. The catalog in `notification.service.ts:23-31` describes `WAITLIST_PROMOTION` as carrying `promotedSessionIds`, which this payload does not have.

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

Line-level trace (`registration.service.ts`):

| Lines | Behavior |
| --- | --- |
| 202 | `checkin:write` (staff and admin) |
| 204 | `findRegistrationByCode(eventId, code)` matches confirmation code **or** QR payload, scoped to the event (`registration.repository.ts:96-103`) |
| 206-208 | 404 if nothing matches |
| 210-212 | 422 unless status is `CONFIRMED` or `CHECKED_IN` |
| 214-222 | only a `CONFIRMED` registration is updated to `CHECKED_IN`, with `checkedInAt` and a history row |
| 224-231 | a `CheckInLog` is written **every time**, including repeat scans |
| 233-240 | audit row |

Consequences, read directly from the lines above:

- scanning the same code twice returns success twice and leaves two `CheckInLog` rows; `checkedInAt` keeps the first time. Staff get no "already checked in" signal.
- `sessionId` is optional and never validated. Any string produces a `SESSION`-scope log; a non-existent ID will fail the foreign key at insert time and return 500. Nothing checks that the attendee reserved that session.
- the client form (`check-in-form.tsx:20`) never sends `sessionId`, so the UI only produces `EVENT`-scope check-ins.
- the status update (line 215) and the log insert (line 224) are separate writes; a failure between them leaves `CHECKED_IN` with no log.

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

The definitions, exactly as written in `reporting.service.ts`:

| Metric | Lines | Definition | Watch out |
| --- | --- | --- | --- |
| `registrationsByEvent` | 15-19 | all registrations, any status | includes cancelled |
| `registrationsByStatus` | 20-27 | count per status across the organization | |
| `checkInCounts` | 28-32 | registrations with a non-null `checkedInAt` | computed but not rendered |
| `attendanceRate` | 33-41 | checked-in / **all** registrations | waitlisted and cancelled rows lower the rate |
| `sessionFillRate` | 42-53 | `RESERVED` selections / session capacity | a cancelled registration's `RESERVED` row still counts |
| `speakerSessionSummary` | 54-62 | speakers and selections per session | `selectionCount` counts every selection status; not rendered |

The admin page's server-rendered cards (`admin/page.tsx:21`) come from `getAdminEventDashboard`, not from the reporting service, and use a different "confirmed" definition (`CONFIRMED` or `CHECKED_IN`, `event.service.ts:177-179`). The two halves of the same page can disagree.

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

What the runner actually does (`job-runner.ts:50-94`):

1. `findMany` up to 50 jobs with `status: PENDING` and `runAt <= now`, oldest first (lines 51-62). The `@@index([status, runAt])` in `schema.prisma:384` matches this query.
2. For each job, one `UPDATE` to `PROCESSING` (lines 68-73), then `deliverJob`, then `SENT` or `FAILED`.
3. Returns `{ processed, sent, failed, note }`.

Limits to know before you call this a queue:

- **Not claim-safe.** The read and the `PROCESSING` update are separate statements. Two overlapping calls to `/api/internal/jobs/run-due` can select the same `PENDING` rows and deliver them twice. A conditional update (`updateMany where { id, status: PENDING }` and checking `count`) or `SELECT ... FOR UPDATE SKIP LOCKED` would fix it.
- **No retry.** `markJobFailed` (lines 20-31) sets `FAILED` and increments `attempts`, but nothing ever moves a `FAILED` job back to `PENDING`. "Retries have a place to live" is true of the schema, not of the code.
- **Stuck jobs.** A crash after line 73 leaves a row in `PROCESSING` forever; nothing re-selects it.
- **The failure path is effectively unreachable.** `deliverJob` only throws when `env.APP_URL` is falsy (lines 38-40), but `APP_URL` has a default (`lib/env.ts:5`). Every job is marked `SENT`.

## Flow 6: staff/admin registration status override

Files:

- `src/app/api/admin/registrations/[registrationId]/status/route.ts`
- `src/modules/registrations/registration.schemas.ts`
- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration-policy.ts`

Path:

1. `requireActor()` (`status/route.ts:22`)
2. body `{ currentStatus, nextStatus, reason? }` is validated (`registration.schemas.ts:7-11`)
3. `assertPermission(actor, "registration:override")` (`registration.service.ts:167`), held by staff and admin
4. `assertRegistrationStatusTransition(input.currentStatus, input.nextStatus)` (line 168)
5. repository update with a history row (lines 170-176)
6. audit row with `fromStatus`/`toStatus` metadata but no `eventId` (lines 178-189)

The verified flaw: step 4 validates the **client's claim** about the current status. The service never reads the stored registration first. A registration that is really `CHECKED_IN` (terminal) can be moved to `CANCELLED` by sending `currentStatus: "CONFIRMED"`, and a `CANCELLED` one can be revived by sending `currentStatus: "WAITLISTED"`. The audit metadata then records the false `fromStatus`.

Side effects this flow does **not** perform:

- moving to `CHECKED_IN` does not set `checkedInAt` and writes no `CheckInLog`, so reporting (which counts `checkedInAt`) never sees it
- moving to `CANCELLED` does not release `RegistrationSession` rows, so the seat stays counted in `reservedCount` and `sessionFillRate`
- moving `WAITLISTED` to `CONFIRMED` does not check capacity and does not enqueue a notification
- a non-existent `registrationId` makes Prisma's `update` throw a not-found error, which `apiError` turns into 500, not 404

## Flow 7: admin creates an event or session

Files: `src/app/api/admin/events/route.ts`, `src/app/api/admin/events/[eventId]/sessions/route.ts`, `src/modules/events/event.service.ts`, `src/modules/events/event.schemas.ts`.

1. `requireActor()`, then `parseJsonBody(createEventSchema)` (`admin/events/route.ts:18-19`)
2. the route fills `organizationId` and `createdById` from the actor (lines 21-22), so a client cannot choose them
3. `createEvent` asserts `event:write` (`event.service.ts:128`), inserts, and writes an audit row
4. for sessions, `createEventSession` asserts `session:write` (line 148) and creates `EventSessionSpeaker` rows from `speakerIds`

Gaps: no check that `endsAt > startsAt` or that the registration window is ordered (`event.schemas.ts:3-17` validates each field alone); a duplicate `slug` violates `@unique` and returns 500; a session's `eventId` is not checked against the actor's organization; unknown `speakerIds` fail the foreign key and return 500.

## Flow 8: upload presign

`POST /api/uploads/presign` (`uploads/presign/route.ts:13-22`): `requireActor()`, `assertPermission(actor, "upload:write")`, Zod check on `kind` and a non-empty `fileName`, then `buildMockUploadPlan` (`upload.service.ts:3-16`). The plan lowercases the name and replaces whitespace with `-`; nothing else is filtered. There is no content type, no size limit, and `../` survives into the storage key (confirmed with an extracted copy). No `UploadAsset` row is written.

## Error-to-status map

Every route wraps its body in `try { ... } catch (error) { return apiError(error); }`. `apiError` (`shared/http.ts:46-58`) returns `error.statusCode` for an `AppError` and 500 for anything else.

| Source | Status |
| --- | --- |
| `requireActor()` with no valid session | 401 |
| `assertPermission` failure | 403 |
| `parseJsonBody` / `parseRouteParams` (bad JSON or Zod failure) | 400 with `details` from `error.flatten()` |
| `AppError` thrown by a service | whatever the service chose (404, 409, 422) |
| Prisma errors (unique violation, foreign key, record not found) | 500 |
| `request.json()` in the login route on malformed JSON | 500 |
