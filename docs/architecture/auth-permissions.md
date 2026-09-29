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

## Session resolution flow

When a protected route needs the current actor:

1. the route or page calls `getSessionContext()` or `requireActor()`
2. `session.ts` reads the cookie
3. it hashes the raw cookie value
4. it looks up the hashed token in `UserSession`
5. it returns an `ActorContext`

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
