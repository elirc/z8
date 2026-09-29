# Testing Strategy

This repo keeps testing light, but the tests that exist are meant to teach where backend teams usually start.

## Current test files

- `src/tests/auth/permissions.test.ts`
- `src/tests/registrations/registration-policy.test.ts`
- `src/tests/registrations/registration.service.test.ts`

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
