# Build Journal

This file explains what was added to the repo so you can tell which parts are foundational versus which parts are later slices.

## Slice 1: project skeleton and baseline docs

Main outcome:

- the repo got a Next.js app shell, initial docs, package contracts, and environment setup

Main files:

- `README.md`
- `package.json`
- `docker-compose.yml`
- `docs/**`

(An earlier version of this journal listed `.env.example` here. That file is not in the repository; the environment variables are only described by `src/lib/env.ts:3-19`.)

Why this matters:

- a real codebase needs shared language before features pile up

Verified state of this slice today:

- `package.json` scripts reference `vitest`, `prisma` and `tsx`, none of which are dependencies. `qrcode` is a dependency that nothing imports.
- `docker-compose.yml` defines one `postgres:16` service on port 5432 with database `event_ops_dashboard` and a named volume. There is no app container.
- `src/lib/env.ts` gives every variable except `DATABASE_URL` a default, including both secrets.

## Slice 2: schema and backend module boundaries

Main outcome:

- the persistent model and feature modules were defined

Main files:

- `prisma/schema.prisma`
- `src/modules/auth/**`
- `src/modules/events/**`
- `src/modules/registrations/**`
- `src/modules/reporting/**`
- `src/modules/shared/**`

Why this matters:

- this is where the real system shape appears

Verified state of this slice today:

- the schema has 17 models and 12 enums (`prisma/schema.prisma`). Four models have no write path: `AttendeeNote`, `UploadAsset`, and in practice `StaffTask` and `IncidentLog` (their services exist but nothing calls them).
- `src/modules/operations/**`, `src/modules/notifications/**` and `src/modules/uploads/**` also exist, so the module list above is not complete; they are covered in slice 4.
- the auth module is complete for login, logout and session resolution. The permission matrix grants three permissions nothing checks (`registration:approve`, `registration:read:all`, `speaker:write`).
- the registration module has the densest logic: `decideRegistration`, the transition table, and the check-in rules. It is also the only module built with an injectable factory (`createRegistrationService`), which is why it is the only one with service tests.

## Slice 3: product-facing flows

Main outcome:

- public browsing, event detail, registration, admin dashboard, reporting, and staff check-in were wired

Main files:

- `src/app/page.tsx`
- `src/app/events/[slug]/page.tsx`
- `src/app/admin/page.tsx`
- `src/app/staff/check-in/page.tsx`
- `src/app/api/**`
- `src/components/**`

Why this matters:

- it shows how UI files connect to backend modules

Verified state of this slice today:

- 12 route files, 6 pages (`/`, `/events/[slug]`, `/login`, `/admin`, `/staff/check-in`, `/my/registrations/[registrationId]`), and 9 components (plus `src/app/providers.tsx` for the React Query client).
- the status override route (`/api/admin/registrations/[registrationId]/status`) and the event/session creation routes have no UI; you can only reach them with an HTTP client.
- `/my/registrations/[registrationId]` exists but nothing links to it.
- every page that calls a service swallows errors into an empty state or a 404, which is why the UI "works" with no database.

## Slice 4: operational side effects and tests

Main outcome:

- async job design, upload planning, and rule-focused tests were added

Main files:

- `src/modules/notifications/**`
- `src/modules/uploads/**`
- `src/tests/**`

Why this matters:

- it pushes the project beyond simple CRUD and into operational backend concerns

Verified state of this slice today:

- `src/modules/notifications/job-runner.ts` processes up to 50 due jobs per call, marks each `PROCESSING`, then `SENT` or `FAILED`. Delivery is a mock that always succeeds while `APP_URL` is set (and it has a default), so in practice every job is `SENT`.
- `src/modules/notifications/notification.service.ts` is a typed catalog of four job types and payload shapes; no code reads it.
- `src/modules/uploads/upload.service.ts` builds a fake presigned URL; no file is stored and no `UploadAsset` row is written.
- `src/tests/**` has 3 files and 6 tests, none of which has been run because `vitest` is not installed.

## Important limitation of this build

Dependencies were intentionally not installed.

That means:

- the repo teaches structure and reasoning
- it does not yet prove every runtime path by execution

What has been executed since: nothing that is committed. The defects listed in `docs/architecture/future-risks.md` come from reading the code with file:line citations. `docs/architecture/testing-strategy.md` lists ten dependency-free tests (transition table, permission matrix, capacity decision, check-in rules, job-secret comparison, upload key building, attendance rate, registration window) that would turn those readings into executed checks. No Prisma, Next.js or database code has been executed.

## What a next slice would most usefully contain

Ordered by how much risk each removes, based on the verified defects in `docs/architecture/future-risks.md`:

1. Install the missing dev tools, add `.env.example`, and get the existing six tests green with a fixed clock.
2. Load the stored status in `updateRegistrationStatus` instead of trusting `currentStatus` (risk 7), with a test that fails first.
3. Gate the admin dashboard on an internal-only permission (risk 9) and hide draft events from public lookups and registration (risk 10).
4. Put the capacity read and the registration insert in one transaction with a row lock (risk 8).
5. Map Prisma `P2002`/`P2003`/`P2025` to 409/422/404 in `apiError` (risk 14), and make the login route use `parseJsonBody`.
6. Release session seats on cancellation and set `checkedInAt` on `CHECKED_IN` overrides (risks 12 and 13).
7. Make the job runner claim-safe and give it a retry policy (risk 16).

## Journal entry template

When you add a slice, append an entry in this shape so the next reader can tell what changed and what was proven:

- **Slice name and goal** (one sentence)
- **Files added or changed**
- **What was run** (exact command and result, or "not run")
- **What is still a stand-in**
- **Known gaps introduced or left open** (with file:line)
