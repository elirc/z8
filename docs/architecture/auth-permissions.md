# Auth and Permissions

This file explains how identity and authorization work in this repo.

## The two separate questions

Authentication asks:

- who is this user?

Authorization asks:

- what is this user allowed to do?

The code keeps those concerns separate on purpose.

## Main auth files

- `src/modules/auth/auth.service.ts`
- `src/modules/auth/auth.repository.ts`
- `src/modules/auth/session.ts`
- `src/modules/auth/permissions.ts`
- `src/modules/auth/auth.schemas.ts`

## Login flow

1. `src/app/login/page.tsx` renders the login page.
2. `src/components/auth/login-form.tsx` submits the user credentials.
3. `src/app/api/auth/login/route.ts` validates the request.
4. `auth.service.ts` looks up the user and checks the password.
5. `session.ts` creates an opaque session token.
6. the raw token is set in a cookie and the hashed token is stored in `UserSession`.

Why store a hashed token in the DB:

- if the DB is leaked, raw session tokens are not sitting there in plaintext

The exact mechanics, with line numbers:

| Step | Code | Detail |
| --- | --- | --- |
| Parse input | `src/app/api/auth/login/route.ts:7-17` | accepts JSON or form data, then `loginSchema` (`auth.schemas.ts:3-6`: valid email, password at least 8 chars) |
| Look up user | `auth.service.ts:15-19` | unknown email throws `AppError(..., 401)` immediately |
| Check password | `auth.service.ts:21-25` | `bcryptjs.compare`; wrong password throws the same 401 message |
| Create token | `session.ts:19-21` | `randomBytes(32).toString("hex")`, 64 hex characters |
| Hash token | `session.ts:13-17` | `sha256(token + ":" + SESSION_SECRET)`; this is a salted hash, not an HMAC, but it serves the same purpose here |
| Persist | `session.ts:39-51` | `UserSession` row with hashed token, 14-day expiry (line 43), `x-forwarded-for` and `user-agent` |
| Set cookie | `session.ts:23-32` | `httpOnly`, `sameSite: "lax"`, `path: "/"`, `secure` only when `NODE_ENV === "production"` |

The cookie is not "signed" in the framework sense, and it does not need to be: it is an unguessable random value, and the server only trusts it after finding its hash in the database. Changing `SESSION_SECRET` invalidates every existing session because every lookup hash changes.

## Session resolution flow

When a protected route needs the current actor:

1. the route or page calls `getSessionContext()` or `requireActor()`
2. `session.ts` reads the cookie
3. it hashes the raw cookie value
4. it looks up the hashed token in `UserSession`
5. it returns an `ActorContext`

Two details in `getSessionContext()` (`session.ts:74-95`) are worth knowing:

- an expired session (`expiresAt < now`, line 84) returns `null` but the row is not deleted
- every successful resolution calls `touchSession` (line 88), which is one `UPDATE` per request; the admin page plus its reporting fetch costs two

`requireActor()` (`session.ts:97-105`) wraps it and throws `AppError("Authentication required", 401)` when there is no session.

`ActorContext` is the small, useful identity object services receive:

- user ID
- organization ID
- email
- first/last name
- role

## Roles in this repo

- `PUBLIC_ATTENDEE`
- `SPEAKER`
- `EVENT_STAFF`
- `ORGANIZER_ADMIN`

## Permission enforcement

Permissions are centralized in:

- `src/modules/auth/permissions.ts`

That file maps each role to explicit permission strings, such as:

- `event:read`
- `event:write`
- `registration:create`
- `registration:override`
- `checkin:write`
- `report:read`

Why this is a good pattern for a junior dev to study:

- you can review auth rules in one place
- server code stays honest even if UI conditions are wrong
- adding a role or permission becomes a deliberate change

## The full matrix and where each permission is checked

Read from `permissions.ts:7-35`, with call sites found by searching `src/` for each string.

| Permission | ATTENDEE | SPEAKER | STAFF | ADMIN | Checked at |
| --- | --- | --- | --- | --- | --- |
| `event:read` | yes | yes | yes | yes | `event.service.ts:165` (admin dashboard) |
| `event:write` | | | | yes | `event.service.ts:128` |
| `session:write` | | | | yes | `event.service.ts:148` |
| `speaker:write` | | | | yes | never checked |
| `registration:create` | yes | | | yes | `registration.service.ts:80` |
| `registration:read:self` | yes | yes | | yes | `registration.service.ts:250` |
| `registration:read:all` | | | yes | yes | never checked |
| `registration:approve` | | | | yes | never checked |
| `registration:override` | | | yes | yes | `registration.service.ts:167` |
| `checkin:write` | | | yes | yes | `registration.service.ts:202` |
| `task:write` | | | yes | yes | `operations.service.ts:15` (function never called) |
| `incident:write` | | | yes | yes | `operations.service.ts:49` (function never called) |
| `report:read` | | | | yes | `reporting.service.ts:10` |
| `upload:write` | | | yes | yes | `api/uploads/presign/route.ts:16` |

Things the matrix tells you once it is laid out:

- `EVENT_STAFF` can override any registration status (`registration:override`) but cannot read reports. Whether staff should be able to cancel attendees is a product question the code answers with "yes".
- `EVENT_STAFF` lacks `registration:read:self`, so `getMyRegistrations` (`registration.service.ts:249-252`) throws 403 for staff; the `/my/registrations/[registrationId]` page catches that and shows 404 (`page.tsx:25-30`).
- `SPEAKER` and `EVENT_STAFF` cannot register for events at all.
- `event:read` is granted to every role, so it does not distinguish internal from public users. That matters below.

Each of these facts can be confirmed by reading `permissions.ts:7-35`; `testing-strategy.md` describes a dependency-free test that would pin them.

## What a protected action looks like

Typical pattern:

1. route handler calls `requireActor()`
2. service calls `assertPermission(actor, "...")`
3. only then does workflow logic run

Example files:

- `src/app/api/staff/check-ins/route.ts`
- `src/modules/registrations/registration.service.ts`

## Important review questions

When reading any protected flow in this repo, ask:

- does the route require a logged-in actor?
- does the service check the right permission?
- is the action still protected if the frontend is bypassed?
- does the system record who performed the action?

## Current simplifications

The auth system is intentionally simple for learning:

- email/password only
- no password reset flow
- no MFA
- no device/session management UI
- no refresh token system

That does not make the boundary unimportant. It makes it easier to study.

## Verified gaps in the auth boundary

Each item below was confirmed by reading the code. Fix sketches are in `future-risks.md`.

1. **The admin dashboard is readable by attendees.** `getAdminEventDashboard` only asserts `event:read` (`event.service.ts:165`), and `PUBLIC_ATTENDEE` has `event:read` (`permissions.ts:8`). So `GET /api/admin/events` and `/admin` show every event in the organization, including `DRAFT` ones, plus registration and waitlist counts, to any logged-in attendee. The reporting card on the same page is protected (`report:read`) and shows an error instead.
2. **The status override trusts the client's idea of the current status.** See `data-flow.md` flow 6.
3. **No organization scoping on writes.** `updateRegistrationStatus`, `checkInAttendee` and `createEventSession` take IDs from the request and never compare the target's `organizationId` with `actor.organizationId`. Only reads (`listAdminEvents`, `getOverview`) filter by organization. In a single-organization deployment this is harmless; it becomes a cross-tenant bug the day a second organization is added.
4. **Login failure modes.** Malformed JSON with `Content-Type: application/json` makes `request.json()` throw a `SyntaxError` at `login/route.ts:10`; a body that is neither JSON nor form data makes `formData()` throw a `TypeError` at line 11. Neither is an `AppError`, so `apiError` returns 500 (`http.ts:54-57`). The other routes use `parseJsonBody`, which catches this (`http.ts:19`) and returns 400.
5. **Email enumeration by timing.** An unknown email returns before any bcrypt work (`auth.service.ts:17-19`); a known email always pays for `compare` (line 21). The messages are identical, but response time differs.
6. **Secrets have public defaults.** `SESSION_SECRET` defaults to `development-secret` and `JOB_RUNNER_SECRET` to `development-job-secret` (`lib/env.ts:6-8`). Nothing fails at startup in production if they are unset.
7. **No rate limiting** on `POST /api/auth/login`.

Checked and clean:

- identity never comes from a request header; the only source is the session cookie
- the job-runner route rejects a missing header (`null !== "..."`) and an empty one
- logout deletes the session row by ID (`auth.service.ts:40-50`) and then clears the cookie

## Exercises

Each has a goal and a **Check** you can verify without running the app.

1. Goal: list every route that does not call `requireActor()`. **Check:** you should find `GET /api/events`, `GET /api/events/[eventId]`, `POST /api/auth/login`, `POST /api/auth/logout` and `POST /api/internal/jobs/run-due`, and be able to say why each is acceptable (or not).
2. Goal: make the admin dashboard internal-only. **Check:** a new permission (for example `event:read:internal`) is granted to staff and admin only, `event.service.ts:165` asserts it, and an attendee gets 403 from `GET /api/admin/events`.
3. Goal: make login return 400 for malformed JSON. **Check:** the route uses `request.json().catch(() => null)` (the same trick as `http.ts:19`) and the Zod failure path produces `"Invalid login payload"` with status 400.
4. Goal: fail fast on missing secrets. **Check:** with `NODE_ENV=production` and no `SESSION_SECRET`, importing `src/lib/env.ts` throws instead of silently using `development-secret`.
5. Goal: remove the timing difference. **Check:** the unknown-email branch compares against a fixed dummy bcrypt hash before throwing, so both branches call `compare` once.
