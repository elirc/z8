# AI Review Checklists For This Repo

Use AI review help on specific files, not on the whole repo at once.

## If the change touches auth

Ask AI to check:

- whether permission enforcement still happens on the server
- whether session handling changed in `session.ts`
- whether the route and service still have clear responsibilities

## If the change touches registration

Ask AI to check:

- duplicate registration prevention
- registration window enforcement
- event capacity versus session capacity handling
- history and audit writes
- whether notification jobs are still queued

## If the change touches reporting

Ask AI to check:

- whether the metric definitions changed
- whether calculations happen on the server
- whether the UI is assuming data the API does not guarantee

## If the change touches check-in

Ask AI to check:

- which statuses are allowed
- where `checkin:write` is enforced
- whether `CheckInLog` and registration state stay in sync

## If the change touches status overrides

Ask AI to check:

- whether the "from" status is loaded from the database, not taken from the request body (today it is taken from the body, `registration.service.ts:168`)
- whether `CHECKED_IN` sets `checkedInAt` and writes a `CheckInLog`
- whether `CANCELLED` releases `RegistrationSession` seats
- whether the audit row includes `eventId`

## If the change touches public event reads

Ask AI to check:

- whether `DRAFT` and `CANCELLED` events are filtered out (today only the list is filtered, `event.repository.ts:8-10`)
- whether registration rejects events that are not open for registration by status, not only by window

## If the change touches jobs or uploads

Ask AI to check:

- whether two overlapping runs can pick the same job (today they can, `job-runner.ts:51-73`)
- whether `FAILED` jobs have a retry path
- whether `JOB_RUNNER_SECRET` can fall back to a default in production (`lib/env.ts:6`)
- whether upload file names are reduced to a safe key and content type and size are checked (`upload.service.ts:7-8`)

## If the change touches error handling

Ask AI to check:

- whether new failure modes throw `AppError` with a deliberate status
- whether Prisma errors that can now occur are mapped (P2002, P2003, P2025)
- whether any route parses the body without `parseJsonBody`

## Questions to ask the AI about its own review

- "Which of your findings did you confirm by reading a specific line? Give the line."
- "Which did you infer without seeing the code?"
- "What did you not look at?"

Discard findings with no line reference until you have confirmed them yourself.

## Always review manually after AI

Especially for:

- auth
- permissions
- schema changes
- status transitions
- anything that should create an audit trail
