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

## Example: check-in or status override

Good context:

- `src/app/api/staff/check-ins/route.ts` or `src/app/api/admin/registrations/[registrationId]/status/route.ts`
- `src/modules/registrations/registration.service.ts` (lines 158-247 cover both workflows)
- `src/modules/registrations/registration-policy.ts`
- `src/modules/registrations/registration.schemas.ts`
- `Registration`, `RegistrationStatusHistory` and `CheckInLog` from `prisma/schema.prisma`

Why: the override and check-in share `updateRegistrationStatus` in the repository but apply different rules. An assistant that sees only one of them will assume the other matches.

## Example: notifications or the job runner

Good context:

- `src/modules/notifications/job-runner.ts`
- `src/app/api/internal/jobs/run-due/route.ts`
- `src/lib/env.ts` (the secret and `APP_URL` defaults change the behavior)
- `src/modules/registrations/registration.service.ts:131-144` (the only enqueue)
- `NotificationJob` from `prisma/schema.prisma:369-385`

## Example: error status codes

Good context:

- `src/modules/shared/http.ts`
- the route that returned the wrong status
- the service function it calls

Without `http.ts`, an assistant cannot know that non-`AppError` errors become 500.

## Context sizes, measured

The registration slice (route, schemas, service, repository, policy, types) is six files and about 500 lines. The whole `src/` tree is 61 tracked files and about 3,000 lines (counted with `wc -l`). That is why "paste the repo" is the wrong default: the registration slice is about a sixth of the code and contains all the rules for the main workflow.

## Facts to state up front

Some facts are not visible in any single file. Include them as plain sentences when they matter:

- "No dependencies are installed; do not claim to have run anything."
- "Identity comes only from the session cookie via `requireActor()`; there is no middleware."
- "`apiError` returns 500 for any error that is not an `AppError`."
- "`event:read` is granted to every role."

## Simple rule

Always include:

- the route or page entrypoint
- the service file
- the repository file if the bug touches persistence
- the relevant schema or test file

And check the answer: an assistant that quotes a line number you can verify is working from your context; one that describes a function that does not exist (for example a `findRegistrationById` repository method, which this repo does not have) is filling gaps from general knowledge.
