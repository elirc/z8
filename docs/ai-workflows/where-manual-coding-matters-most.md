# Where Manual Coding Matters Most In This Repo

These are the places where you should slow down and think for yourself even if AI helps.

## 1. `prisma/schema.prisma`

Why:

- schema choices affect everything above them
- bad names and bad relationships spread through the whole codebase

## 2. `src/modules/auth/**`

Why:

- auth bugs create false confidence
- permission mistakes are easy to miss in UI testing

## 3. `src/modules/registrations/registration.service.ts`

Why:

- this is the core business workflow
- small mistakes change product behavior in important ways

## 4. `src/modules/registrations/registration-policy.ts`

Why:

- status transitions are business rules, not implementation details

## 5. `src/modules/reporting/reporting.service.ts`

Why:

- metrics definitions often look simple but can be semantically wrong

## 6. any code that should write history or audit data

Examples:

- `RegistrationStatusHistory`
- `CheckInLog`
- `AdminActionLog`
- `NotificationJob`

Why:

- these writes are easy to forget
- the bug may not show up until ops or support needs the missing history later

## 7. `src/modules/shared/http.ts`

Why:

- `apiError` decides the HTTP status of every failure in the app; a small change here changes all 12 routes
- the current gap (Prisma errors become 500) is a one-function fix that an assistant can easily over-engineer

## 8. `src/lib/env.ts`

Why:

- the defaults on `JOB_RUNNER_SECRET` and `SESSION_SECRET` (lines 6 and 8) decide whether a misconfigured deployment is open or closed
- assistants tend to add defaults to "make it run", which is exactly the wrong move for secrets

## Evidence from the current code

Each of these areas already contains a defect that looks fine at a glance. That is the reason to slow down.

| Area | Looks fine because | Actually |
| --- | --- | --- |
| `registration-policy.ts` | clean allow-list, tested | the service feeds it the client's `currentStatus` (`registration.service.ts:168`) |
| `permissions.ts` | centralized and readable | `event:read` is shared by all roles yet guards the admin dashboard |
| `registration.service.ts` create path | checks duplicate, window, capacity | the capacity check and insert are not atomic |
| `reporting.service.ts` | one clear return object | attendance denominator includes cancelled; overrides lack `checkedInAt` |
| `job-runner.ts` | status moves through `PROCESSING` | no claim, no retry, failure path unreachable while `APP_URL` has a default |
| `schema.prisma` | rich history tables | `fromStatus` never written; session seats never released |

## A manual-review routine for these files

1. Read the diff without the AI summary first.
2. For every changed condition, write the input that makes it true and the input that makes it false.
3. For every new write, ask what happens if it succeeds and the next write fails.
4. For every permission string, search for where it is checked.
5. Only then read the AI's explanation and compare.
