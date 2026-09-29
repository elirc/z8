# Context To Give AI For This Repo

When you ask AI for help on this project, give it the smallest set of files that defines the workflow.

## Example: attendee registration

Good context:

- `src/app/api/events/[eventId]/registrations/route.ts`
- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`
- `src/modules/registrations/registration.schemas.ts`
- relevant parts of `prisma/schema.prisma`

Why this is enough:

- it shows the route boundary
- it shows the workflow rules
- it shows the DB writes

## Example: auth bug

Good context:

- `src/modules/auth/session.ts`
- `src/modules/auth/auth.service.ts`
- `src/modules/auth/auth.repository.ts`
- `src/modules/auth/permissions.ts`
- the route handler that failed

## Example: reporting confusion

Good context:

- `src/modules/reporting/reporting.service.ts`
- `src/modules/reporting/reporting.repository.ts`
- `src/components/dashboard/reporting-overview.tsx`
- the report route

## Bad context for this repo

- the whole repository pasted at once
- only the UI component for a backend bug
- only the Prisma schema without the service that uses it
- vague prompts like "make this more scalable"

## Simple rule

Always include:

- the route or page entrypoint
- the service file
- the repository file if the bug touches persistence
- the relevant schema or test file
