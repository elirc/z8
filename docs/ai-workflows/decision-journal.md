# AI Decision Journal

This file records the AI-related decisions that are specific to this repo.

## Decision: keep AI support tied to exact files and workflows

Reason:

- this codebase is easiest to understand when the route, service, repository, and schema are read together

What that means in practice:

- ask AI about registration using the registration files
- ask AI about auth using the auth files
- ask AI about reporting using the reporting files

## Decision: use AI more for explanation and review than for architecture invention

Reason:

- the architecture is already chosen in this repo
- juniors benefit more from understanding why files are separated than from generating new abstractions

Good uses:

- explain file ownership
- find doc drift
- spot missing edge cases
- draft tests for existing service logic

Less good uses:

- asking AI to redesign the whole stack
- asking AI for abstract best practices with no repo context

## Decision: claims about behavior must be checkable

Reason:

- nothing in this repo has been run against a database, so "it works" can only mean "I read it and can cite the lines"

What that means in practice:

- an AI explanation of a flow should cite file:line, and a human spot-checks at least two citations
- a claim that something was executed must say what was executed and the result, and point at a committed artifact (a test file, a log) that a reviewer can re-run. A claim with no artifact is treated as "read, not run". The defect list in `docs/architecture/future-risks.md` follows this rule: every item is a reading of cited lines, and `docs/architecture/testing-strategy.md` lists the dependency-free tests that would turn each reading into an executed check.

## Decision: defects are documented with symptom, location, cause and fix

Reason:

- a learner can verify each part independently, and an AI assistant can be asked to check a single part

Where it is applied: `docs/architecture/future-risks.md` risks 7-18 and the debugging scenarios in `docs/learning/how-to-review-this-codebase.md`.

## Decision: AI may draft tests, but a human chooses what the test asserts

Reason:

- the hard part in this repo is deciding the rule (what should attendance rate count? should staff be allowed to cancel?), not writing the assertion
- an assistant asked to "add tests for reporting" will happily assert the current behavior, including the questionable denominator in `reporting.service.ts:33-41`

What that means in practice:

- write the expected values yourself first, then ask AI to make the test compile and run

## Open questions (not yet decided)

These are product decisions the code currently answers implicitly. Record the decision here when one is made.

- Should `EVENT_STAFF` be able to cancel registrations? (Today: yes, via `registration:override`.)
- Should repeat check-ins be allowed silently? (Today: yes.)
- Should attendance rate include cancelled registrations in the denominator? (Today: yes.)
- Should the job runner retry `FAILED` jobs? (Today: no.)
