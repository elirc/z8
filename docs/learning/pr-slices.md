# PR Slices

These slices explain how the repo could have been reviewed in smaller chunks.

That helps a junior dev learn that strong teams do not usually ship a whole system as one giant diff.

## PR 1: repo foundation and shared contracts

Purpose:

- create the project shell and set shared expectations

Main files:

- `package.json`
- `.env.example`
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
