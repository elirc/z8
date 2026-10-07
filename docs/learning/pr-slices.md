# PR Slices

These slices explain how the repo could have been reviewed in smaller chunks.

That helps a junior dev learn that strong teams do not usually ship a whole system as one giant diff.

## PR 1: repo foundation and shared contracts

Purpose:

- create the project shell and set shared expectations

Main files:

- `package.json`
- `.env.example` (planned; not present in the repository today)
- `docker-compose.yml`
- `README.md`
- `docs/**`
- `src/app/layout.tsx`
- `src/app/globals.css`

Reviewer should focus on:

- does the project direction make sense?
- are the docs truthful?
- are the shared conventions clear?

## PR 2: schema, auth, and registration core

Purpose:

- land the most important backend rules first

Main files:

- `prisma/schema.prisma`
- `src/modules/auth/**`
- `src/modules/registrations/**`
- `src/modules/events/**`
- `src/modules/shared/**`

Reviewer should focus on:

- are auth and permission boundaries explicit?
- are registration state transitions sensible?
- is audit/history modeled clearly?

What a junior reviewer might miss:

- whether session capacity and event capacity are treated as separate concerns

## PR 3: public pages, admin page, and API routes

Purpose:

- connect backend modules to actual product entrypoints

Main files:

- `src/app/page.tsx`
- `src/app/events/[slug]/page.tsx`
- `src/app/admin/page.tsx`
- `src/app/api/**`
- `src/components/events/**`
- `src/components/dashboard/**`

Reviewer should focus on:

- is business logic still kept out of components?
- are route handlers thin?
- do server and client components have clear responsibilities?

## PR 4: reporting, check-in, notifications, and tests

Purpose:

- add operational backend behavior beyond simple registration

Main files:

- `src/modules/reporting/**`
- `src/modules/notifications/**`
- `src/modules/uploads/**`
- `src/app/staff/check-in/page.tsx`
- `src/tests/**`

Reviewer should focus on:

- are metrics calculated on the server?
- is check-in treated as a workflow?
- do tests cover rules instead of only shallow rendering?

## What a careful reviewer would have caught in each PR

These are the verified defects from `docs/architecture/future-risks.md`, assigned to the PR where they would first appear. Use them to practice: read the PR's files, try to find the issue yourself, then check the line.

### PR 1

- `package.json` scripts call `vitest`, `prisma` and `tsx`, which are not dependencies. A reviewer can catch this by running each script once.
- `src/lib/env.ts:6` and `:8` give both secrets public defaults. Ask: "what happens in production if this is unset?"
- `.env.example` is referenced by docs but not committed.

### PR 2

- `registration.service.ts:168` validates the transition with the client's `currentStatus` (risk 7). The question "where does the from-state come from?" finds it.
- `registration.service.ts:82-129` reads capacity and inserts without a transaction (risk 8). The junior-missable point listed above (event versus session capacity) is handled; the concurrency point is not.
- `registration.repository.ts:61-65`, `86-92` never write `fromStatus`.
- `permissions.ts:8` grants `event:read` to attendees, which later guards the admin dashboard (risk 9). This is easiest to see in PR 3, but the root cause lands here.
- `registration.service.ts:134-137` uses `WAITLIST_PROMOTION` for a new waitlist entry.

### PR 3

- `event.repository.ts:27-30` returns draft events from the public detail route (risk 10).
- `api/auth/login/route.ts:9-11` parses JSON by hand and returns 500 on malformed input.
- `admin/page.tsx:9-21` checks for a session but not for an internal role.
- Every page's `.catch(() => [])` hides database failures.

### PR 4

- `job-runner.ts:51-73` selects then updates, so overlapping runs double-deliver; `FAILED` is terminal (risk 16).
- `upload.service.ts:7-8` keeps `../` in storage keys and has no type or size checks (risk 17).
- `reporting.service.ts:33-41` counts cancelled and waitlisted registrations in the attendance denominator.
- `registration.service.ts:214-231` logs repeat check-ins without telling staff (risk 11).
- `src/tests/**` hard-codes a 2026 registration window against the real clock.

## A sharper slicing, if you were doing it again

The four PRs above are large. A reviewer has an easier time with slices that each contain one rule and its test:

1. Tooling only: dev dependencies, `.env.example`, a green empty test run.
2. Schema plus migration, no code.
3. Auth: login, sessions, the permission table, and tests for the matrix.
4. Registration create: `decideRegistration` with tests first, then the route.
5. Status override and the transition table, with a test that the stored status is used.
6. Check-in, with repeat-scan tests.
7. Public pages and admin page (read paths only).
8. Reporting, with tests for each metric definition.
9. Notifications and the job runner, with a test for overlapping runs.
10. Uploads.

**Check** for any slice you write: the PR description names the rule it adds, the test that proves it, and what it deliberately leaves out.
