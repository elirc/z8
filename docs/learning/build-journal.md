# Build Journal

This file explains what was added to the repo so you can tell which parts are foundational versus which parts are later slices.

## Slice 1: project skeleton and baseline docs

Main outcome:

- the repo got a Next.js app shell, initial docs, package contracts, and environment setup

Main files:

- `README.md`
- `package.json`
- `.env.example`
- `docker-compose.yml`
- `docs/**`

Why this matters:

- a real codebase needs shared language before features pile up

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

## Slice 4: operational side effects and tests

Main outcome:

- async job design, upload planning, and rule-focused tests were added

Main files:

- `src/modules/notifications/**`
- `src/modules/uploads/**`
- `src/tests/**`

Why this matters:

- it pushes the project beyond simple CRUD and into operational backend concerns

## Important limitation of this build

Dependencies were intentionally not installed.

That means:

- the repo teaches structure and reasoning
- it does not yet prove every runtime path by execution
