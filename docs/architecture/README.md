# Architecture Overview

This folder explains how the Event Operations Dashboard is put together in code, not just in theory.

If you are new to the repo, read these files in this order:

1. `README.md`
2. `domain-model.md`
3. `data-flow.md`
4. `auth-permissions.md`
5. `frontend-backend-structure.md`
6. `database-design.md`
7. `testing-strategy.md`
8. `future-risks.md`

## The short version

This is a modular monolith built inside one Next.js app.

That means:

- one app deployment
- one PostgreSQL database
- one Prisma schema
- one auth/session system
- one codebase with clear internal boundaries

The code is still split into layers so features stay reviewable:

- `src/app/**`
  - page entrypoints and REST route handlers
- `src/components/**`
  - reusable UI components
- `src/modules/**`
  - backend-oriented feature logic
- `src/lib/**`
  - shared infrastructure helpers
- `prisma/schema.prisma`
  - database model

## The most important rule in this codebase

Business rules should not live in React components.

The intended flow is:

1. A page or client component triggers a request.
2. A route handler validates input and loads auth context.
3. A service enforces workflow rules.
4. A repository talks to Prisma.
5. Audit/history and async side effects are recorded explicitly.

You can see that pattern in the attendee registration flow:

- `src/app/events/[slug]/page.tsx`
- `src/components/events/registration-form.tsx`
- `src/app/api/events/[eventId]/registrations/route.ts`
- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`
- `prisma/schema.prisma`

## What is fully represented versus partially represented

Represented in code:

- public event browsing
- event detail pages
- attendee registration workflow
- session selection and capacity decisions
- custom session auth
- explicit RBAC
- admin dashboard summaries
- reporting endpoints
- staff check-in workflow
- upload planning endpoint
- notification job design
- audit and history tables
- light tests around rules and workflow logic

Partially represented or intentionally incomplete:

- full CRUD screens for every operational table
- real file/object storage integration
- real background worker deployment
- real email/SMS delivery
- true transactional contention handling for hot capacity updates
- full e2e browser test coverage

That split is intentional. The repo is trying to teach structure and reasoning first.
