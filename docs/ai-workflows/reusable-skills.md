# Repeatable AI Tasks In This Repo

These are the repeatable tasks where AI tends to help on this codebase.

## 1. feature tracing

Prompt shape:

- "Trace the registration workflow from page to DB."

Useful files:

- page or route
- service
- repository
- schema

## 2. doc drift checking

Prompt shape:

- "Compare `docs/architecture/data-flow.md` to the current registration code and list anything stale."

## 3. edge-case review

Prompt shape:

- "Review `registration.service.ts` for missing edge cases around capacity, duplicate requests, and status transitions."

## 4. test gap detection

Prompt shape:

- "Look at `src/tests/**` and tell me which important registration or reporting rules are still untested."

## 5. onboarding explanations

Prompt shape:

- "Explain this codebase to a junior developer starting with `ActorContext`, then registration flow, then reporting flow."
