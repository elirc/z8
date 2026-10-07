# Backend Concepts To Study

These are the backend ideas this repo is trying to teach, with pointers to where they show up.

## 1. actor context

What it means:

- a small identity object passed into backend workflows

Where to study:

- `src/modules/auth/auth.types.ts`
- `src/modules/auth/session.ts`

## 2. centralized RBAC

What it means:

- permission rules live in one reviewable place

Where to study:

- `src/modules/auth/permissions.ts`

## 3. service versus repository responsibilities

What it means:

- services decide what should happen
- repositories decide how to read/write it

Where to study:

- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`
- `src/modules/events/event.service.ts`
- `src/modules/events/event.repository.ts`

## 4. workflow state transitions

What it means:

- state changes should be deliberate and validated

Where to study:

- `src/modules/registrations/registration-policy.ts`
- `src/modules/registrations/registration.service.ts`

## 5. current state versus event history

What it means:

- one table stores what is true now
- another table stores what happened over time

Where to study:

- `Registration` vs `RegistrationStatusHistory`
- `Registration.checkedInAt` vs `CheckInLog`
- `AdminActionLog`

## 6. backend-owned metrics

What it means:

- important product metrics should be defined on the server

Where to study:

- `src/modules/reporting/reporting.service.ts`
- `src/components/dashboard/reporting-overview.tsx`

## 7. queueable side effects

What it means:

- expensive or operational side effects should be observable and retryable

Where to study:

- `NotificationJob` in `prisma/schema.prisma`
- `src/modules/notifications/job-runner.ts`

## 8. planned domain versus implemented UI

What it means:

- the schema can be ahead of the screens

Where to study:

- `StaffTask`
- `IncidentLog`
- `AttendeeNote`

That is a normal product engineering pattern when backend modeling comes before full UI coverage.

## The same concepts, at line level

For each concept: the exact lines, what they show, where this repo falls short, and a self-check.

### 1. Actor context

- Lines: `auth.types.ts:3-10` (the type), `session.ts:56-72` (`toActor`), `session.ts:97-105` (`requireActor`).
- Shows: services take an `ActorContext`, not a request. That is why `createRegistrationService` can be tested with a plain object for the actor.
- Short of ideal: `organizationId` is on the actor but only read paths use it; writes never compare it to the target row's organization.
- **Check:** name the two services that filter by `actor.organizationId`. (Answer: `getAdminEventDashboard` via `listAdminEvents`, and `getOverviewReport` via `getOverview`.)

### 2. Centralized RBAC

- Lines: `permissions.ts:7-35`.
- Shows: one table to review for every role.
- Short of ideal: centralized does not mean correct. `event:read` is shared by all roles yet guards the internal dashboard; three permissions are never checked.
- **Check:** which role has `registration:override` but not `registration:create`? (`EVENT_STAFF`.)

### 3. Service versus repository

- Lines: `registration.service.ts:73-156` versus `registration.repository.ts:40-71`.
- Shows: the service decides `CONFIRMED`/`WAITLISTED`; the repository turns the decision into one nested Prisma write.
- Short of ideal: the repository returns a fresh Prisma call per method, so the service cannot put several of them in one transaction without changing the repository's shape (for example, accepting a transaction client).
- **Check:** which repository method would need a transaction client to fix overbooking? (`findEventForRegistration` and `createRegistration`, together.)

### 4. Workflow state transitions

- Lines: `registration-policy.ts:5-23`.
- Shows: an explicit allow-list; terminal states have empty arrays.
- Short of ideal: the "from" state comes from the request (`registration.service.ts:168`). A transition table is only as good as the source of its inputs.
- **Check:** can a `WAITLISTED` registration go straight to `CHECKED_IN`? (No: the table rejects it, and check-in rejects non-confirmed with 422.)

### 5. Current state versus event history

- Lines: `registration.repository.ts:61-65` and `86-92` (history rows), `registration.service.ts:224-231` (`CheckInLog`).
- Shows: every status change appends a history row in the same Prisma call as the update.
- Short of ideal: `fromStatus` is never set; and `checkedInAt` (state) can disagree with `status` after an admin override.
- **Check:** after two scans of the same badge, how many `CheckInLog` rows and how many `CHECKED_IN` history rows exist? (Two logs, one history row.)

### 6. Backend-owned metrics

- Lines: `reporting.service.ts:14-63`; the client only formats with `formatPercent` (`lib/utils.ts:13-15`).
- Shows: the definition of "attendance rate" lives in one place.
- Short of ideal: the definitions themselves are questionable (denominator includes cancelled), and the admin page uses a second definition of "confirmed" from `event.service.ts:177-179`.
- **Check:** an event has registrations with status `CONFIRMED` x10, `WAITLISTED` x5, `CANCELLED` x5 and `CHECKED_IN` x8 (all 8 with `checkedInAt` set). What attendance rate is shown? (8 / 28, which `formatPercent` rounds to 29%. Counting only people who could attend, 8 / 18 would be 44%.)

### 7. Queueable side effects

- Lines: `registration.service.ts:131-144` (enqueue), `job-runner.ts:50-94` (process), `run-due/route.ts:5-18` (trigger).
- Shows: the request only writes a row; delivery happens later and is recorded.
- Short of ideal: no claim step (double delivery under overlap), no retry, stuck `PROCESSING` rows, and the enqueue is not in the same transaction as the registration.
- **Check:** what status does a job have between line 73 and line 77 of `job-runner.ts`? (`PROCESSING`.)

### 8. Planned domain versus implemented UI

- Lines: `operations.service.ts:6-73` (two services with no caller), `schema.prisma:325-336` (`AttendeeNote`).
- Shows: the schema and service shape can land before the UI.
- Short of ideal: unused code is still code to review. The operations services check `task:write` and `incident:write` correctly, but nobody has exercised them.
- **Check:** what would a route for `createStaffTask` need that the function does not do? (Body validation, and a check that `eventId` belongs to the actor's organization.)

## Two more concepts worth adding to your list

### 9. Error translation at one boundary

`shared/http.ts:46-58` is the only place an error becomes an HTTP response. Learn the trade-off: one mapper keeps routes thin, but anything the mapper does not know about (Prisma errors) becomes a 500. **Check:** which status does a duplicate registration get from the pre-check, and which from a race? (409 and 500.)

### 10. Read-then-write races (TOCTOU)

Any time the code reads a value, decides, then writes, ask what changes in between. In this repo: capacity (`registration.service.ts:82-129`), duplicate registration (same lines, saved by the unique key), and job claiming (`job-runner.ts:51-73`). **Check:** of those three, which one does the database already protect? (Duplicate registration.)
