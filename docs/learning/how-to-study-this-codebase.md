# How To Study This Codebase

If you read this repo from the UI inward, you will miss the real shape of the system.

Use this order instead.

## Step 1: understand the data model first

Read:

- `prisma/schema.prisma`
- `docs/architecture/domain-model.md`

Questions to answer:

- what are the main tables?
- which tables represent current state?
- which tables represent history or operational events?

## Step 2: understand identity and permissions

Read:

- `src/modules/auth/auth.types.ts`
- `src/modules/auth/permissions.ts`
- `src/modules/auth/session.ts`
- `docs/architecture/auth-permissions.md`

Questions to answer:

- what is an `ActorContext`?
- how does a cookie become a logged-in user?
- where is the real permission enforcement?

## Step 3: trace one complete workflow

Start with attendee registration.

Read:

- `src/app/events/[slug]/page.tsx`
- `src/components/events/registration-form.tsx`
- `src/app/api/events/[eventId]/registrations/route.ts`
- `src/modules/registrations/registration.schemas.ts`
- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`

Questions to answer:

- where is request validation?
- where is duplicate-registration prevention?
- where is waitlist behavior decided?
- where are history and notifications written?

## Step 4: compare that workflow to another one

Next read staff check-in:

- `src/app/staff/check-in/page.tsx`
- `src/components/dashboard/check-in-form.tsx`
- `src/app/api/staff/check-ins/route.ts`
- `src/modules/registrations/registration.service.ts`

This helps you notice the repeated structure:

- UI starts the action
- route parses the request
- service enforces rules
- repository persists state

## Step 5: read the admin/reporting path

Read:

- `src/app/admin/page.tsx`
- `src/components/dashboard/reporting-overview.tsx`
- `src/app/api/reports/overview/route.ts`
- `src/modules/reporting/reporting.service.ts`
- `src/modules/reporting/reporting.repository.ts`

Questions to answer:

- what metrics are calculated on the server?
- why is React Query used here?
- where would reporting performance problems show up later?

## Step 6: only then read the smaller utilities

Read:

- `src/modules/shared/http.ts`
- `src/modules/shared/audit.service.ts`
- `src/lib/db.ts`
- `src/lib/env.ts`
- `src/lib/api-client.ts`

These files make more sense after you know the main flows they support.

## Answers to the step questions (check yourself)

Try each step's questions first, then compare.

- **Step 1.** Current state: `Registration`, `RegistrationSession`, `Event`, `EventSession`, `NotificationJob.status`. History or operational events: `RegistrationStatusHistory`, `CheckInLog`, `AdminActionLog`. `StaffTask`, `IncidentLog` and `AttendeeNote` are current-state tables with no write path yet.
- **Step 2.** `ActorContext` is defined at `auth.types.ts:3-10`. A cookie becomes a user in `getSessionContext` (`session.ts:74-95`): read cookie, hash it, look up `UserSession`, check expiry, map the joined user. Real enforcement is `assertPermission` inside services.
- **Step 3.** Request validation: `parseRouteParams` and `parseJsonBody` in the route (lines 18-19). Duplicate prevention: `registration.service.ts:91-93` plus the database unique key. Waitlist: `decideRegistration` (43-66). History: the nested create at `registration.repository.ts:61-65`. Notifications: `registration.service.ts:131-144`.
- **Step 5.** Server metrics: all six in `reporting.service.ts:14-63`. React Query is used because the report is fetched from a client component after first render, with loading and error states. Performance: `reporting.repository.ts:5-33` loads every row for the organization on each request.

## Exercise ladder (Goal + Check)

Work from the top. Each check can be confirmed by reading code or by a scratch `node --test` file; none needs a database.

### Level 1: read

1. Goal: list every status code `POST /api/events/[eventId]/registrations` can return. **Check:** 201, 400, 401, 403, 404, 409, 422 and 500, each tied to a line.
2. Goal: find every caller of `recordAdminAction`. **Check:** five call sites across `event.service.ts`, `operations.service.ts` and the registration factory wiring (`registration.service.ts:258`); the registration service itself calls the injected `recordAudit` three times.
3. Goal: find which permissions are never checked. **Check:** `speaker:write`, `registration:read:all`, `registration:approve`.

### Level 2: predict

4. Goal: predict `decideRegistration({ total: 100, reserved: 99 }, [{ sessionId: "a", capacity: 10, reservedCount: 10 }])`. **Check:** `CONFIRMED` for the event, `WAITLISTED` for session `a`.
5. Goal: predict what happens when an attendee selects a session ID from another event. **Check:** the filter at `registration.service.ts:101-102` excludes it, the size comparison at `:109-111` then throws a 422 "One or more requested sessions were not found", and nothing is created, queued or audited (`tests/registration-session-selection.test.mjs:37-41`).
6. Goal: predict the result of scanning a waitlisted attendee's code. **Check:** 422 "Only confirmed attendees may check in" (line 211).

### Level 3: run the pure parts

7. Goal: copy `validTransitions` and `assertRegistrationStatusTransition` into a `.mjs` and test all 25 pairs with `node --test`. **Check:** exactly 8 pairs pass.
8. Goal: reproduce the last-seat race with a fake async store (two calls read the same count, then both insert). **Check:** both return `CONFIRMED`. `docs/architecture/testing-strategy.md` describes the expected outcome.

### Level 4: change (on a branch, with dependencies installed)

9. Goal: make the status override read the stored status. **Check:** a request claiming `currentStatus: "CONFIRMED"` for a `CHECKED_IN` registration returns 422.
10. Goal: hide draft events from the public. **Check:** `GET /api/events/<draftId>` returns 404 and `/events/<draft-slug>` shows the not-found page.
11. Goal: make check-in report repeat scans. **Check:** the response includes `alreadyCheckedIn: true` on the second scan and the form shows it.

### Level 5: design

12. Goal: write a one-page plan for transaction-safe capacity. **Check:** it names where the transaction starts and ends, what is locked, what happens to the notification and audit writes on rollback, and how you would test it with parallel requests.

## Common misreadings

- "The page validates registration." It does not; `registration-form.tsx` only collects IDs.
- "Check-in uses the transition table." It does not call `assertRegistrationStatusTransition`; it has its own status check at line 210.
- "`event:read` means internal access." Every role has it, including attendees.
- "Failed jobs are retried." Nothing moves `FAILED` back to `PENDING`.
- "The seed creates demo users." `prisma/seed.ts` only prints.
