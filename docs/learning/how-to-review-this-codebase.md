# How To Review This Codebase

If you are reviewing a change in this repo, use this order.

## 1. review auth and permissions first

Main files:

- `src/modules/auth/permissions.ts`
- `src/modules/auth/session.ts`
- relevant route handler

Questions:

- can the wrong actor reach this code?
- is the permission check in the service, not only the UI?

## 2. review workflow rules next

Main files:

- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration-policy.ts`
- `src/modules/events/event.service.ts`

Questions:

- can this code create an impossible state?
- are transitions explicit?
- does the code handle the unhappy path clearly?

## 3. review persistence and history

Main files:

- repository file for the feature
- `prisma/schema.prisma`
- `src/modules/shared/audit.service.ts`

Questions:

- is the right table being written?
- is history or audit data missing?
- is current state being confused with event history?

## 4. review the route boundary

Main files:

- feature `route.ts`
- feature `*.schemas.ts`
- `src/modules/shared/http.ts`

Questions:

- are params and body validated?
- is error handling clear?
- is the route too smart?

## 5. review the UI last

Questions:

- does the UI match backend behavior?
- is the component mostly presentation and interaction state?
- would the system still be safe if someone bypassed the UI?

## Signs of a weak change in this repo

- Prisma queries added directly in page components
- permission checks only in React
- route handlers growing into workflow engines
- missing `RegistrationStatusHistory`, `CheckInLog`, or `AdminActionLog` writes for important actions
- reporting math moved into client components

## Each review question, with a real answer from this repo

The questions above are easier to apply once you have seen them catch something. Every example below is in the current code.

| Question | Example in this repo |
| --- | --- |
| Can the wrong actor reach this code? | An attendee can read the admin dashboard: `event.service.ts:165` asserts `event:read`, which every role has. |
| Is the permission check in the service? | Yes everywhere except uploads, where it is in the route (`uploads/presign/route.ts:16`). Acceptable because there is no upload service logic, but note it. |
| Can this code create an impossible state? | Yes: the override validates the client's `currentStatus`, so `CHECKED_IN -> CANCELLED` goes through (`registration.service.ts:168`). |
| Are transitions explicit? | The table is explicit (`registration-policy.ts:5-11`), but check-in sets `CHECKED_IN` without calling it (`registration.service.ts:214-222`). That is safe only because of the status check at 210. |
| Does the code handle the unhappy path? | Partly: 404/409/422 are explicit, but Prisma errors all become 500 (`shared/http.ts:54-57`). |
| Is history or audit data missing? | `fromStatus` is never written; the override's audit row has no `eventId` (`registration.service.ts:178-189`). |
| Is current state confused with history? | Reporting uses `checkedInAt` (state) while the override sets `status` only, so they disagree (`reporting.service.ts:31`). |
| Are params and body validated? | Yes, through `parseJsonBody`/`parseRouteParams`, except login, which parses by hand and 500s on bad JSON (`login/route.ts:9-11`). |
| Is the route too smart? | The login route is the smartest: it branches on content type. Every other route is under 40 lines. |
| Does the UI match backend behavior? | No: the login form redirects attendees to `/admin` (`login-form.tsx:21`); the check-in form cannot send `sessionId`. |
| Is it safe if the UI is bypassed? | Mostly. The UI never offers draft events, but the API returns them by ID and accepts registrations for them. |

## Concurrency questions to add to every review

The checklist above is about single requests. Add these for any write path:

- Is there a read followed by a write that depends on it? (`createRegistration` reads counts then inserts.)
- If two requests run this at once, what is the worst outcome? (Overbooking; duplicate job delivery in `job-runner.ts:51-73`.)
- Does a database constraint back up the check? (Yes for one registration per attendee; no for capacity.)
- If the second write fails, is the first one rolled back? (No: registration, job and audit are three separate writes.)

## Debugging scenarios

Use the format **symptom -> where to look -> cause -> fix**. Each cause was confirmed in the code.

1. **"Registration window is closed" on every registration in tests.**
   Where: `src/tests/registrations/registration.service.test.ts` window dates; `registration.service.ts:95-98`.
   Cause: the tests hard-code a 2026 window and the service uses the real clock.
   Fix: fake timers or an injected `now`.

2. **Attendee sees "Unable to load reporting data: Missing permission: report:read" on `/admin`.**
   Where: `admin/page.tsx:61`, `reporting.service.ts:10`.
   Cause: the page only checks for a session, so non-admins reach it; the event cards load (they need `event:read`) but the report card does not.
   Fix: check the role or an internal permission before rendering the page.

3. **Session shows full but several attendees cancelled.**
   Where: `event.repository.ts:44-49` counts `RESERVED` rows; `registration.repository.ts:72-95` never touches them.
   Cause: cancellation changes the registration, not its session selections.
   Fix: cancel the `RegistrationSession` rows in the same transaction.

4. **Attendance rate looks too low.**
   Where: `reporting.service.ts:33-41`.
   Cause: the denominator is every registration, including waitlisted and cancelled; and admin `CHECKED_IN` overrides have no `checkedInAt`.
   Fix: decide the definition (probably checked-in / confirmed-or-checked-in) and set `checkedInAt` on every path to `CHECKED_IN`.

5. **`POST /api/admin/events` returns 500 instead of a validation error.**
   Where: `shared/http.ts:46-58`.
   Cause: a duplicate `slug` (unique, `schema.prisma:163`) raises a Prisma error, not an `AppError`.
   Fix: map `P2002` to 409 with the conflicting field name.

6. **Every notification job is `SENT`, even with email "broken".**
   Where: `job-runner.ts:33-48`.
   Cause: `deliverJob` is a mock that only throws if `APP_URL` is falsy, and `APP_URL` has a default.
   Fix: none needed for learning mode; when real delivery is added, make sure its failures throw so `markJobFailed` runs.

7. **Login returns 500 from a curl script.**
   Where: `login/route.ts:9-11`.
   Cause: malformed JSON (or a body sent with the wrong content type) throws before Zod runs.
   Fix: parse defensively, as `parseJsonBody` does.

8. **Staff report that a badge "worked twice".**
   Where: `registration.service.ts:210-231`.
   Cause: repeat scans are allowed and logged without a warning.
   Fix: return an `alreadyCheckedIn` flag and show it in `check-in-form.tsx`.

## Review exercise

Pick one of the scenarios above and write a review comment for the line that causes it. **Check:** your comment names the file and line, states the observable symptom, proposes a fix, and says what test would prove the fix. Compare it with the matching entry in `docs/architecture/future-risks.md`.
