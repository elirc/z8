# Repeatable AI Tasks In This Repo

These are the repeatable tasks where AI tends to help on this codebase.

## 1. feature tracing

Prompt shape:

- "Trace the registration workflow from page to DB."

Useful files:

- page or route
- service
- repository
- schema

## 2. doc drift checking

Prompt shape:

- "Compare `docs/architecture/data-flow.md` to the current registration code and list anything stale."

## 3. edge-case review

Prompt shape:

- "Review `registration.service.ts` for missing edge cases around capacity, duplicate requests, and status transitions."

## 4. test gap detection

Prompt shape:

- "Look at `src/tests/**` and tell me which important registration or reporting rules are still untested."

## 5. onboarding explanations

Prompt shape:

- "Explain this codebase to a junior developer starting with `ActorContext`, then registration flow, then reporting flow."

## 6. permission matrix audit

Prompt shape:

- "From `src/modules/auth/permissions.ts`, build a role-by-permission table. Then search `src/` for each permission string and list where it is checked. Flag permissions that are granted but never checked, and checks that every role passes."

Expected result today: three never-checked permissions (`registration:approve`, `registration:read:all`, `speaker:write`) and one check every role passes (`event:read` on the admin dashboard). If the assistant finds different results, compare against `docs/architecture/auth-permissions.md`.

## 7. pure-function extraction for quick tests

Prompt shape:

- "Copy `decideRegistration` from `registration.service.ts` into a standalone `.mjs` with types removed and write `node:test` cases for: event full, session full, both full, zero-capacity session."

Why it works here: `decideRegistration`, `assertRegistrationStatusTransition` and the permission table have no Prisma or Next.js imports beyond types and `AppError`, so they can run under plain Node without installing Prisma or Next.js. `docs/architecture/testing-strategy.md` lists ten such checks, each with the expected result derived from the cited lines.

## 8. error-path walk

Prompt shape:

- "For route `<path>`, list every way it can fail and the HTTP status for each: `requireActor`, parsing, permission, each `AppError` in the service, and any Prisma error. Cite the line for each."

Why: the happy path is well documented; the 500s are where this repo surprises people.

## 9. race-condition scan

Prompt shape:

- "In `<service file>`, find every place where a value is read, a decision is made, and a write follows in a separate statement. For each, say whether a database constraint protects it."

Known answers to check against: capacity (not protected), duplicate registration (protected by `@@unique([eventId, attendeeId])`), job claiming in `job-runner.ts` (not protected).

## Reuse tips

- Keep the expected answers next to each skill (as above). A template with a known answer doubles as a test of whether the assistant read the files.
- When the code changes, update the expected answer in the same PR.
