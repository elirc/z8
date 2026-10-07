# One Agent vs Subagents In This Repo

For this codebase, one main agent is usually enough.

Why:

- auth, registration, reporting, and schema decisions are tightly connected
- most important changes touch overlapping files
- too many parallel agents would fragment the domain context

## When one agent is the right choice

Use one agent for:

- registration workflow changes
- auth/permission changes
- schema changes
- reporting definition changes
- docs updates tied to backend code

Why:

- these changes need one coherent mental model

## When a second agent can help

A second agent can be useful for narrow tasks such as:

- mapping which files a feature touches
- drafting tests for an already-stable service file
- reviewing whether docs still match code after a change

Example:

- main agent updates `registration.service.ts`
- second agent checks `docs/architecture/data-flow.md` and `docs/learning/file-reading-order.md` for drift

## When subagents are a bad fit here

- changing `prisma/schema.prisma` and feature services at the same time
- changing auth and route handlers in parallel without shared context
- editing the same docs from multiple threads

## Why the coupling is real here (file-level evidence)

- `registration.service.ts` contains three workflows (create, override, check-in) that share one repository method, `updateRegistrationStatus` (`registration.repository.ts:72-95`). Splitting "fix check-in" and "fix override" across two agents means two agents editing the same function.
- `apiError` in `shared/http.ts` is used by every route. A change to error mapping affects all 12 route files at once.
- `permissions.ts` is imported by four service files (`event.service.ts`, `operations.service.ts`, `registration.service.ts`, `reporting.service.ts`), one route (`uploads/presign/route.ts`) and one test. A permission change is a cross-cutting change even when it is one line.
- The docs repeat the same line references across `README.md`, `docs/architecture/*` and `docs/learning/*`. Two agents editing docs in parallel will produce conflicting line numbers.

## Worked split for a realistic task

Task: fix the status override so it reads the stored status (`future-risks.md` risk 7).

| Work item | Who | Why |
| --- | --- | --- |
| Add `findRegistrationById` to the repository and use it in `updateRegistrationStatus` | main agent | touches the service's core rule |
| Write the failing test first in `registration.service.test.ts` | main agent | the test defines the rule |
| List every doc that mentions `currentStatus` or the override flow | second agent, read-only | narrow, no edits |
| Update those docs after the code lands | main agent | one writer per file |

Read-only helpers are the safe use of a second agent here: searching, listing references, checking line numbers. Writers should not overlap.

## Signals you split too far

- two agents both report editing `registration.service.ts`
- a doc cites a line number that only exists in one agent's version of a file
- an agent "fixes" a test by changing the expected value instead of the code

## Signals one agent is not enough

- the task is purely mechanical across many files (for example, updating every `route.ts` to a new error helper) and each file is independent
- you need an independent reviewer who has not seen the implementation reasoning
