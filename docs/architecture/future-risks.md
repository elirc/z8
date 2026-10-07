# Future Risks

This file is here so a junior dev can see how stronger engineers think beyond the current happy path.

## Risk 1: registration capacity is not truly concurrency-safe yet

Where to look:

- `src/modules/registrations/registration.service.ts`

What the current code does:

- reads counts
- decides confirmed vs waitlisted
- writes the registration

What the future risk is:

- two requests at the same time could both see available capacity

What a stronger future implementation would likely add:

- transaction boundaries
- row locking or another concurrency strategy
- clearer handling of oversubscription races

## Risk 2: auth is educational, not production-hardened

Where to look:

- `src/modules/auth/session.ts`
- `src/modules/auth/auth.service.ts`

What is missing:

- password reset
- MFA
- session management UI
- stronger secrets handling and rotation
- deeper abuse protection

## Risk 3: reporting is computed from transactional reads

Where to look:

- `src/modules/reporting/reporting.repository.ts`
- `src/modules/reporting/reporting.service.ts`

Why this may become a problem:

- as event volume grows, live aggregate queries may become expensive

Likely future directions:

- precomputed summaries
- event-level reporting tables
- cached analytics snapshots

## Risk 4: uploads are only planned, not truly integrated

Where to look:

- `src/modules/uploads/upload.service.ts`
- `src/app/api/uploads/presign/route.ts`

Why this matters:

- file handling has trust-boundary problems
- content type validation and malware scanning matter
- object storage consistency matters

## Risk 5: async jobs need stronger idempotency rules

Where to look:

- `src/modules/notifications/job-runner.ts`
- `NotificationJob` in `prisma/schema.prisma`

Current strength:

- jobs are at least explicit and observable

Current gap:

- repeated delivery and retry behavior are not hardened

## Risk 6: some schema areas are modeled ahead of full UI support

Examples:

- `StaffTask`
- `IncidentLog`
- `AttendeeNote`

Why this is okay:

- the domain is being modeled deliberately

What to watch:

- docs and UI should eventually catch up so those models do not become dead weight

---

# Verified defects (present in the code today)

Risks 1-6 above are about scale and hardening. The items below are concrete defects confirmed by reading the code. None of them has been executed: nothing in this repository has been run against Next.js, Prisma or PostgreSQL, and no test for these defects is committed. `testing-strategy.md` describes dependency-free tests that would reproduce the pure-logic ones.

Each item uses the format **symptom -> where to look -> cause -> fix**.

## Risk 7: status override bypasses the transition table

- Symptom: a checked-in attendee shows as `CANCELLED`, or a cancelled registration comes back as `CONFIRMED`, even though `validTransitions` says `CHECKED_IN` and `CANCELLED` are terminal.
- Where to look: `registration.service.ts:167-176`, `registration.schemas.ts:7-11`.
- Cause: `assertRegistrationStatusTransition(input.currentStatus, input.nextStatus)` checks the `currentStatus` field from the request body. The stored status is never loaded.
- Fix: load the registration by ID, use its `status` as the "from" value, and ignore (or reject a mismatched) `currentStatus`. Better still, do the read and the update in one transaction or use `updateMany({ where: { id, status: stored } })` so a concurrent change is detected.

## Risk 8: last-seat overbooking

- Symptom: `confirmedCount` greater than `attendeeCapacity`, or a session with more `RESERVED` rows than `capacity`.
- Where to look: `registration.service.ts:82-129`.
- Cause: the count is read at line 83, the decision is made at line 113, and the insert happens at line 122, in separate statements with no lock. Two requests that both read "9 of 10" both confirm. With a capacity of 10 and nine confirmed seats, both requests would see 9 and both would insert `CONFIRMED`, leaving 11.
- Fix: wrap the read and insert in `db.$transaction` with `SELECT ... FOR UPDATE` on the event row (Prisma needs `$queryRaw` for that), or keep a `confirmedCount` column and increment it with a conditional `UPDATE ... WHERE confirmedCount < attendeeCapacity`, treating zero affected rows as "waitlist".

## Risk 9: attendees can read the internal event dashboard

- Symptom: a `PUBLIC_ATTENDEE` opens `/admin` and sees every event card, including drafts and waitlist counts.
- Where to look: `event.service.ts:164-165`, `permissions.ts:8`.
- Cause: the dashboard asserts `event:read`, which every role has.
- Fix: assert an internal permission (for example the unused `registration:read:all`, which only staff and admin hold, or a new `event:read:internal`).

## Risk 10: draft events are public and open for registration

- Symptom: an event with `status: DRAFT` is visible at `/events/<slug>` and accepts registrations.
- Where to look: `event.repository.ts:27-30` and `58-60` (no status filter), `registration.repository.ts:5-7`, `registration.service.ts:95-98` (window check only).
- Cause: only `listPublishedEvents` filters by status (`event.repository.ts:8-10`).
- Fix: filter `status in [PUBLISHED, LIVE]` in both public lookups, and reject registration in the service when the event is not `PUBLISHED` or `LIVE`.

## Risk 11: duplicate check-in is silent

- Symptom: the same badge scanned twice reports success twice; `CheckInLog` has duplicate rows.
- Where to look: `registration.service.ts:210-231`.
- Cause: `CHECKED_IN` is allowed through on purpose (line 210), and the log insert runs unconditionally (line 224).
- Fix: keep logging repeat scans if operations wants them, but return `alreadyCheckedIn: true` with the original `checkedInAt` so staff notice a shared or copied code.

## Risk 12: admin `CHECKED_IN` override is invisible to reports

- Symptom: an attendee marked checked in through the status route does not appear in attendance rate.
- Where to look: `registration.service.ts:170-176` versus `reporting.service.ts:31` and `35`.
- Cause: the override never passes `checkedInAt`, and reporting counts `checkedInAt`, not `status`.
- Fix: route `CHECKED_IN` overrides through `checkInAttendee`, or set `checkedInAt` and write a `CheckInLog` in the override path.

## Risk 13: cancellation does not release seats

- Symptom: a session shows "Reserved seats: 20 / Capacity: 20" after several attendees cancelled; new registrants are waitlisted.
- Where to look: `registration.repository.ts:72-95`, `event.repository.ts:44-49`, `registration.repository.ts:19-24`.
- Cause: reserved counts are `RegistrationSession` rows with `status: RESERVED`; the status update never touches them. The event-level count (`CONFIRMED`/`CHECKED_IN`) does drop, so event and session counts diverge.
- Fix: in the same transaction as the status change, set the registration's session rows to `CANCELLED` (the enum value already exists, `schema.prisma:43`). Then decide whether to promote from the waitlist.

## Risk 14: database errors become 500 (and some validation does too)

- Symptom: a duplicate registration race, a duplicate event slug, a bad `speakerIds` entry, or a non-existent `registrationId` in the status route returns `{"error":"Internal server error"}` with 500.
- Where to look: `shared/http.ts:46-58`.
- Cause: only `AppError` is mapped; Prisma's `P2002` (unique), `P2003` (foreign key) and `P2025` (not found) fall through.
- Fix: map those three codes to 409, 422 and 404 in `apiError`, and keep logging everything else.

Related: `POST /api/auth/login` with malformed JSON returns 500 because the route calls `request.json()` directly (`login/route.ts:10`). `Request.json()` rejects with a `SyntaxError` on a body such as `{bad`, and nothing in the route catches it. Use `parseJsonBody` or add `.catch(() => null)`.

## Risk 15: public default secrets

- Symptom: anyone can trigger `POST /api/internal/jobs/run-due` on a deployment where `JOB_RUNNER_SECRET` was never set.
- Where to look: `lib/env.ts:6` and `8`, `api/internal/jobs/run-due/route.ts:9`.
- Cause: Zod `.default("development-job-secret")` fills the value, so the comparison is against a string published in this repository. The comparison itself is sound: a missing header (`null`) and an empty header both fail. `!==` is not constant-time, which matters little next to a known default.
- Fix: no defaults for secrets when `NODE_ENV === "production"`; fail at startup instead. Use `crypto.timingSafeEqual` on equal-length buffers for the compare.

## Risk 16: job runner can double-send and never retries

- Where to look: `job-runner.ts:51-86`.
- Cause and fix: see `data-flow.md` flow 5. Claim jobs with a conditional update, add a retry policy that moves `FAILED` back to `PENDING` with a backoff `runAt` until `attempts` reaches a limit, and reap rows stuck in `PROCESSING`.

## Risk 17: upload plan trusts the file name

- Symptom: a storage key like `event_banner/1712345678-../../evil-script.exe`.
- Where to look: `upload.service.ts:7-8`, `api/uploads/presign/route.ts:8-11`.
- Cause: the only normalization is lowercase plus whitespace-to-dash. There is no content type, extension allow-list, or size field in the request.
- Fix: generate the key from a random ID plus a validated extension, accept `contentType` and `size` in the schema and check them against an allow-list per `kind`, and sign those limits into the real presigned URL when storage is wired.

## Risk 18: granted-but-unchecked permissions and uncalled services

- `registration:approve`, `registration:read:all` and `speaker:write` appear only in `permissions.ts`.
- `createStaffTask`, `createIncident` and `notificationWorkflowCatalog` are exported and never imported.
- Why it matters: a reviewer reading the matrix assumes these permissions protect something. Either wire them or remove them so the matrix stays honest.

## Things checked that were not defects

- No header-derived identity: `requireActor()` reads only the session cookie.
- `parseJsonBody` returns 400, not 500, for bad JSON and Zod failures (`http.ts:19-24`).
- The attendee self-view cannot show someone else's registration: it filters the actor's own list (`my/registrations/[registrationId]/page.tsx:25-26`).
- `organizationId` and `createdById` on new events come from the actor, not the body (`admin/events/route.ts:21-22`).
