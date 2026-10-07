# Database Design

This file explains why the Prisma schema looks the way it does and how it supports the code.

## Where the database shape lives

- `prisma/schema.prisma`

That file is the real source of truth for the persistent model.

## Main design choices

### 1. current-state tables plus history/log tables

Examples:

- current state: `Registration`
- history: `RegistrationStatusHistory`
- event log: `CheckInLog`
- admin audit: `AdminActionLog`

Why this matters:

- operational systems need to answer "what happened?" not only "what is true right now?"

### 2. explicit join tables where the relationship has meaning

Examples:

- `EventSessionSpeaker`
- `RegistrationSession`

These are not just many-to-many shortcuts.

They matter because:

- session selection has its own status
- speaker/session relationships may gain more metadata later

### 3. queue state lives in the relational model too

Example:

- `NotificationJob`

Why:

- async work should be inspectable
- retries and failures need a durable place to live

## How schema decisions support current code

### Registration workflow

Relevant models:

- `Event`
- `EventSession`
- `Registration`
- `RegistrationSession`
- `RegistrationStatusHistory`

Relevant code:

- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`

Why the schema works for this flow:

- it supports one registration per attendee per event
- it supports event-level and session-level capacity decisions
- it stores both current status and status history

### Check-in workflow

Relevant models:

- `Registration`
- `CheckInLog`

Why not only `checkedInAt` on the registration:

- staff may need multiple check-in records over time
- session-level and event-level check-ins are different
- actor identity belongs on the log event

### Admin and reporting workflow

Relevant models:

- `Event`
- `Registration`
- `EventSession`
- `EventSessionSpeaker`

Relevant code:

- `src/modules/reporting/reporting.repository.ts`
- `src/modules/reporting/reporting.service.ts`

Why this matters:

- reports are aggregations over the transactional tables
- the schema needs enough structure to compute rates and counts clearly

## Tables that are designed ahead of UI

Some models are in the schema before they have full UI coverage:

- `StaffTask`
- `IncidentLog`
- `AttendeeNote`
- `UploadAsset`

This is not waste.

It reflects a real product engineering habit:

- model the operational domain early
- add UI slices over time

## Important constraints to notice

- `Event.slug` is unique
- `Registration.confirmationCode` is unique
- `Registration` has a unique `(eventId, attendeeId)` pair
- `NotificationJob` is queryable by status and due time

These constraints are part of the backend design, not just schema trivia.

With line numbers in `prisma/schema.prisma`: `Event.slug @unique` (163), `Registration.confirmationCode @unique` (232), `@@unique([eventId, attendeeId])` (246), `NotificationJob @@index([status, runAt])` (384), `UserSession.sessionToken @unique` (132), `User.email @unique` (106).

## How the code uses (and does not use) those constraints

| Constraint | What the code does | What happens on a violation |
| --- | --- | --- |
| `(eventId, attendeeId)` unique | the service pre-checks with `findExistingRegistration` and throws 409 (`registration.service.ts:91-93`) | two concurrent requests both pass the pre-check; the second insert violates the constraint and returns 500, not 409 |
| `confirmationCode` unique | `buildConfirmationCode` uses `Math.random()` for 6 base-36 characters (`registration.service.ts:39-41`) | a collision returns 500; there is no retry |
| `Event.slug` unique | no pre-check | a duplicate slug returns 500 from `POST /api/admin/events` |
| `qrCodePayload` | **not** unique and not indexed | `findRegistrationByCode` uses `OR` across both columns with `eventId` (`registration.repository.ts:96-103`); there is no index on `(eventId, confirmationCode)` either, though the unique index on `confirmationCode` covers the first branch |

The lesson: a database constraint is the real guarantee; the service's pre-check is a friendlier error message. Code that relies on both should translate the database error (Prisma code `P2002`) into the same 409 the pre-check returns.

## Fields that exist but are never written

Confirmed by searching `src/` for each name:

- `RegistrationStatusHistory.fromStatus` (line 264): both history writes (`registration.repository.ts:61-65` and `86-92`) set only `toStatus`, `changedById` and `reason`. The history therefore cannot answer "from what?" without reading the previous row.
- `Registration.staffNotes` (line 235)
- `StaffTask.dueAt` (line 300)
- `NotificationJob.status = CANCELLED` (enum value, line 83)
- `SessionSelectionStatus.CANCELLED` (line 43): no code path ever cancels a session selection
- every column of `AttendeeNote` and `UploadAsset`

## Cascades worth knowing

- Deleting an `Event` cascades to sessions, registrations, check-in logs, tasks, incidents and attendee notes, but sets `AdminActionLog.eventId` and `NotificationJob.eventId` to null (`onDelete: SetNull`, lines 348 and 381). The audit trail survives the event.
- Deleting a `User` cascades to their registrations and login sessions. `AdminActionLog.actorId` is set to null, so you keep the action but lose who did it.
- Relations with no explicit `onDelete` take Prisma's defaults: optional relations (for example `CheckInLog.session`, `CheckInLog.checkedInBy`, `RegistrationStatusHistory.changedBy`) set the foreign key to null; required ones (for example `Event.createdBy`, line 182) restrict. So you cannot delete a user who created an event without reassigning it first. Confirm against the generated migration SQL once one exists.

## Missing migration history

There is no `prisma/migrations/` folder. The first `npm run db:migrate` creates the baseline. Until then, the schema is a design document that has never been applied to a database.

## Exercises

1. Goal: record `fromStatus`. **Check:** `updateRegistrationStatus` in the repository receives the previous status and writes it; the initial create writes `fromStatus: null` on purpose.
2. Goal: make duplicate registration races return 409. **Check:** catching Prisma `P2002` in the service (or in `apiError`) produces `AppError("Attendee is already registered for this event", 409)`.
3. Goal: release session seats on cancellation. **Check:** after moving a registration to `CANCELLED`, its `RegistrationSession` rows are `CANCELLED` and `reservedCount` on the event page drops.
4. Goal: explain why `CheckInLog` has its own `eventId` when the registration already has one. **Check:** your answer mentions the `@@index([eventId, checkedInAt])` (line 289) for "who came in during the last hour" queries without a join.
