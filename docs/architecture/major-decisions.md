# Major Decisions

This file records the architectural choices that most affect how the code is organized.

## Decision 1: modular monolith instead of multiple services

Chosen:

- one Next.js app with internal module boundaries

Why this matters:

- it determines where features live
- it decides how expensive local development is
- it shapes how easy the code is to read end to end

Options considered:

1. modular monolith in one app
2. separate frontend and backend services
3. separate public app and internal ops app
4. mostly route-handler-driven code with little shared module structure

Why the current choice fits this repo:

- the domain is rich, but still small enough for one team to own in one deployable unit
- juniors can trace one feature without jumping across multiple repos
- backend patterns are still visible because services and repositories are separate

What this changes in the code:

- route handlers live under `src/app/api/**`
- workflow logic lives under `src/modules/**`
- pages can directly call services for server-rendered data when appropriate

Pain points to expect later:

- public pages and internal ops may eventually want separate deploy cadence
- background jobs may eventually deserve their own process
- multi-tenant support would increase boundary pressure

## Decision 2: custom database-backed sessions instead of a framework-managed auth layer

Chosen:

- opaque session tokens stored in `UserSession`

Main files:

- `src/modules/auth/auth.service.ts`
- `src/modules/auth/auth.repository.ts`
- `src/modules/auth/session.ts`
- `prisma/schema.prisma`

Why this fits the learning goal:

- the session flow is visible instead of hidden behind framework defaults
- permission enforcement can stay separate from login/session plumbing
- database rows make revocation and audit correlation easier to reason about

What a junior dev should notice:

- login and authorization are different problems
- a valid cookie is not the same thing as permission to act

## Decision 3: service and repository split, but only where it helps

Chosen:

- services own workflow rules
- repositories own Prisma access
- thin mapping code does not get extra abstraction just for the sake of abstraction

Main examples:

- `src/modules/events/event.service.ts`
- `src/modules/events/event.repository.ts`
- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`

Why this matters:

- it keeps route handlers small
- it gives tests a stable place to target
- it reduces the chance that business logic gets duplicated between routes and UI

What a junior dev often does instead:

- puts validation, permissions, workflow rules, database calls, and response shaping in one route file

What the stronger pattern looks like here:

- route: parse HTTP concerns
- service: decide what should happen
- repository: perform the reads and writes

## Decision 4: history tables are first-class, not a later cleanup

Chosen:

- keep current-state tables and explicit history/log tables side by side

Main schema examples:

- `Registration`
- `RegistrationStatusHistory`
- `CheckInLog`
- `AdminActionLog`
- `NotificationJob`

Why this matters for event operations:

- staff need to know not only the current status, but how it got there
- check-ins and overrides are operational events, not just booleans
- reporting becomes easier when state changes are modeled deliberately

Where the code does not yet live up to it: `fromStatus` is never written (`registration.repository.ts:61-65`, `86-92`), and the history, `CheckInLog` and `AdminActionLog` writes are separate statements from the state change, not one transaction. See `database-design.md`.

## Decisions visible in the code (not stated elsewhere)

These are read from how the code is written. They are descriptions of what the code does, not recorded history of why.

### Dependency injection only where tests need it

`registration.service.ts:68-254` exports `createRegistrationService({ repository, recordAudit })`, and the module-level instance is built at lines 256-259. That is what lets `src/tests/registrations/registration.service.test.ts` pass `vi.fn()` repositories without a database. The event, reporting and operations services do **not** use this pattern; they create their repository at module load (`event.service.ts:11`, `reporting.service.ts:7`) and import `db` directly. Testing them would need module mocking. Consistency would be a reasonable follow-up, but the registration service is where the rules are dense enough to justify it.

### `AppError` is the only way to choose an HTTP status

`shared/http.ts:4-13` defines `AppError(message, statusCode = 400, details?)`. Services throw it with 401, 403, 404, 409 and 422; routes never set a status themselves except the success codes (201 on creates). The upside is one error mapper. The downside, documented in `future-risks.md` risk 14, is that every non-`AppError` becomes 500.

### Learning-mode stand-ins instead of real integrations

- uploads: `buildMockUploadPlan` returns a URL under `UPLOADS_BASE_URL` with a note saying to replace it (`upload.service.ts:14`)
- email: `deliverJob` returns `{ delivered: true, transport: "mock-email" }` (`job-runner.ts:42-47`)
- seed: `prisma/seed.ts` prints a plan instead of inserting rows

Each stand-in keeps the call shape a real integration would need, so the replacement is local.

### Pages call services directly; client components call routes

Server components (`page.tsx`, `events/[slug]/page.tsx`, `admin/page.tsx`, `my/registrations/[registrationId]/page.tsx`) import services. Client components (`registration-form.tsx`, `check-in-form.tsx`, `reporting-overview.tsx`, `login-form.tsx`) use `apiClient` and React Query. That keeps the permission checks in the service layer for both paths, which is why a missing permission in a service (risk 9) affects the page and the API route equally.

### Sessions in the database instead of signed stateless tokens

Covered in decision 2. The practical consequence visible in code: every authenticated request does a lookup and an update (`session.ts:82` and `88`). Revocation is immediate (delete the row), which a stateless JWT cannot offer without a deny list.
