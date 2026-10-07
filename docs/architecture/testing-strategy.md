# Testing Strategy

This repo keeps testing light, but the tests that exist are meant to teach where backend teams usually start.

## Current test files

- `src/tests/auth/permissions.test.ts`
- `src/tests/registrations/registration-policy.test.ts`
- `src/tests/registrations/registration.service.test.ts`

What they assert, exactly:

| File | Tests | Assertions |
| --- | --- | --- |
| `permissions.test.ts` | 2 | admin has `report:read`; attendee lacks `session:write` |
| `registration-policy.test.ts` | 2 | `CONFIRMED -> CHECKED_IN` allowed; `CANCELLED -> CONFIRMED` throws `AppError` |
| `registration.service.test.ts` | 2 | capacity available -> `CONFIRMED`, `RESERVED` session, `REGISTRATION_CONFIRMATION` job, audit called; capacity 1 with 1 confirmed -> `WAITLISTED` |

Important: these six tests **cannot run as committed**. `npm test` calls `vitest run`, but `vitest` is not in `package.json` or `package-lock.json`. `vitest.config.ts` is ready (alias `@` -> `src`, node environment, `src/tests/**/*.test.ts`), so adding the dev dependency is the first step. It may not be the last: `registration.service.test.ts` imports the real `registration.service.ts`, which imports `@/lib/db` (`registration.service.ts:1`), and `src/lib/db.ts:7-11` constructs a `PrismaClient` at module load. That import needs a generated Prisma client (`npm run db:generate`) even though the tests never query the database.

A second, quieter issue: both service tests hard-code a registration window of `2026-01-01T00:00:00.000Z` to `2026-12-31T00:00:00.000Z` (`registration.service.test.ts:31-32`, `:80-81`) and the service compares against the real `new Date()` (`registration.service.ts:95-98`). From `2026-12-31T00:00:00.001Z` onward both tests will fail with "Registration window is closed" (422). Use `vi.useFakeTimers()` with `vi.setSystemTime(...)`, or inject a clock.

## Why these tests were chosen

### `permissions.test.ts`

What it teaches:

- RBAC should be easy to verify
- permission logic should stay centralized and predictable

Why it matters:

- permission regressions can be subtle and dangerous

### `registration-policy.test.ts`

What it teaches:

- status transitions are business rules
- invalid state changes should fail loudly

Why it matters:

- workflow bugs are often more damaging than rendering bugs

### `registration.service.test.ts`

What it teaches:

- service logic can be tested without a real database when dependencies are injected cleanly
- workflows are good test targets because they combine rules and side effects

Why it matters:

- it protects the core attendee flow
- it shows why the service/repository split is useful

## What is not tested yet

- real Prisma queries against a test database
- route-handler-level integration tests
- full login flow
- full check-in flow
- reporting math edge cases
- uploads
- background jobs

## If you want to extend testing in a sensible order

1. add service tests for check-in edge cases
2. add tests for reporting calculations
3. add route tests for registration and check-in endpoints
4. add database-backed integration tests once dependencies are actually installed
5. add e2e tests only after the core flows are stable

## A junior-friendly rule of thumb

Do not start by testing everything.

Start by testing:

- permissions
- state transitions
- important workflow decisions

Those are the places where a broken backend can still "look fine" in the UI.

## The committed `node:test` file

`tests/registration-session-selection.test.mjs` sits outside the Vitest suite (`vitest.config.ts` only includes `src/tests/**/*.test.ts`) and no `package.json` script runs it. It loads the real `src/modules/registrations/registration.service.ts` through `tests/helpers/load-typescript.mjs`, stubbing `@/lib/db`, `next/server`, `zod` and the audit service (`registration-session-selection.test.mjs:22-29`), and passes a hand-written repository double whose registration window runs from 2000 to 2100 (`:13`), so it does not share the clock problem above. Its five cases:

| Lines | Case | What it pins |
| --- | --- | --- |
| 31-35 | valid session | `CONFIRMED`, one create, one audit |
| 37-41 | unknown session only | 422 with "not found"; zero creates, notifications and audits |
| 43-47 | valid plus unknown | rejected; zero creates |
| 50-56 | duplicate IDs; forbidden role | `['s1','s1']` yields one `RESERVED` selection; a `SPEAKER` gets 403 and nothing is created |
| 57-61 | notification failure | the registration is already created when `enqueueNotification` throws, and no audit row is written |

The last case documents the non-atomic write sequence described in `data-flow.md` flow 1 rather than fixing it.

## Dependency-free checks you can write today

Nothing in this repository has been executed for this guide. Besides the three Vitest files in `src/tests`, one `node:test` file is committed under `tests/` (see the next section).  The pure rules, however, have no runtime dependency on Prisma or Next.js, so they can be copied (TypeScript types stripped, logic unchanged) into a single `.mjs` file and run with Node's built-in runner (`node --test <file>.mjs`). The table lists ten such tests and the result each one should produce, derived by reading the cited lines:

| Test | Copy from | Expected result (from reading the code) |
| --- | --- | --- |
| transition table | `registration-policy.ts:5-23` | `CANCELLED` and `CHECKED_IN` have no exits; `CONFIRMED -> WAITLISTED` is allowed; `PENDING -> PENDING` is rejected (there is no same-status shortcut); errors carry 422 |
| permission matrix | `permissions.ts:7-45` | staff hold `registration:override` but not `report:read` or `registration:create`; speakers cannot register; `assertPermission` for an attendee on `report:read` throws a 403 `AppError` |
| `decideRegistration` | `registration.service.ts:43-66` | a full event waitlists every session; a full session waitlists only itself; a zero-capacity session always waitlists (`0 >= 0`); over-capacity counts never throw |
| last-seat race | the same function plus a fake async store | two concurrent requests that both read "9 of 10" both return `CONFIRMED`, leaving 11 |
| status override | `registration.service.ts:158-176` with a stubbed store | a stored `CHECKED_IN` becomes `CANCELLED` when the client claims `CONFIRMED`; a `CANCELLED` row becomes `CONFIRMED` when the client claims `WAITLISTED` |
| check-in | `registration.service.ts:194-247` with a stubbed store | a second scan succeeds and adds a second log; `checkedInAt` is unchanged; `WAITLISTED` gives 422; a code from another event gives 404; any `sessionId` string gives `SESSION` scope |
| job secret | `run-due/route.ts:7-11` plus `env.ts:6` | `null` and `""` headers are rejected; `development-job-secret` is accepted when the env var is unset |
| upload plan | `upload.service.ts:3-16` | `"../../Evil Script.EXE"` becomes `event_banner/<timestamp>-../../evil-script.exe` |
| attendance rate | `reporting.service.ts:33-41` | 1 checked in out of 4 registrations of any status is 25%; zero registrations is 0 |
| registration window | `registration.service.ts:95-98` | both window ends are inclusive (the checks are strict `>` / `<`); one millisecond after close is rejected |

The login route's malformed-JSON behaviour belongs on this list too: `request.json()` at `login/route.ts:10` rejects with a `SyntaxError` on a body like `{bad`, and the route has no handler for it.

You can repeat this technique for any function that has no Prisma or Next.js import: copy it into an `.mjs`, delete the type annotations, and use `node:test` plus `node:assert/strict`.

## Test ladder (Goal + Check)

Work through these in order. Each one names the file to change and the observable result.

1. Goal: make the existing suite runnable. **Check:** after adding `vitest` as a dev dependency, `npm test` reports 6 passed.
2. Goal: make the service tests date-proof. **Check:** with the system clock set to `2027-06-01`, the two service tests still pass.
3. Goal: pin down the full transition table. **Check:** a `it.each` over all 25 `(from, to)` pairs matches `validTransitions` exactly (8 allowed, 17 rejected).
4. Goal: test check-in edge cases. **Check:** using `createRegistrationService` with `vi.fn()` repositories, you have tests for not found (404), waitlisted (422), first scan (one `updateRegistrationStatus` call), and repeat scan (zero `updateRegistrationStatus` calls, one `createCheckIn` call).
5. Goal: write a failing test for risk 7. **Check:** a test where `findRegistrationById` (which you add to the repository) returns `CHECKED_IN` and the body claims `CONFIRMED -> CANCELLED`; it fails today and passes after the fix.
6. Goal: test reporting math. **Check:** extract the mapping in `reporting.service.ts:14-63` into a pure function that takes the event array, then assert attendance rate, fill rate and zero-capacity behavior without a database.
7. Goal: route-level tests. **Check:** calling the `POST` export of `api/staff/check-ins/route.ts` with a mocked `requireActor` and a bad body returns 400 with `details`.
8. Goal: a real concurrency test. **Check:** against a test PostgreSQL database, 20 parallel registrations for an event with capacity 10 produce exactly 10 `CONFIRMED` rows after your fix for risk 8.

Count for step 3: `PENDING` 3 exits, `CONFIRMED` 3, `WAITLISTED` 2, `CANCELLED` 0, `CHECKED_IN` 0, so 8 allowed of 25.
