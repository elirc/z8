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

## Always review manually after AI

Especially for:

- auth
- permissions
- schema changes
- status transitions
- anything that should create an audit trail
