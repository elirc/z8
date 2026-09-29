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
