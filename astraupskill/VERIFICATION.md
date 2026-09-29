# Verification

The staged runtime check executed with Node's built-in test runner:

```text
node --experimental-vm-modules --test tests/registration-session-selection.test.mjs
```

It passed five subtests: valid requested session persists and audits through the real service; unknown requested session is rejected before create, notification, or audit; mixed valid and unknown selection is rejected at the service boundary. The test loads the actual `src/modules/registrations/registration.service.ts` source through [tests/helpers/load-typescript.mjs](../tests/helpers/load-typescript.mjs). Its injected repository and audit arrays are explicit I/O doubles, while the selection, permission call, status decision, and error path come from production source.

This evidence does not cover native Vitest, Next route handlers, Prisma client execution, database composite uniqueness, capacity races, notification worker behavior, or audit persistence. It also does not claim that duplicate input IDs are invalid; the implementation intentionally deduplicates them for the completeness comparison. A future integration check should exercise a real database with event-owned sessions and concurrent registrations. The original production file is preserved at [snapshots/src/modules/registrations/registration.service.ts](snapshots/src/modules/registrations/registration.service.ts), allowing the before/after claim to be audited.

Runtime review addition: the real AppError and permission policy now execute. Duplicate session IDs produce one reservation; a SPEAKER is refused403. Notification failure follows the create adapter call and prevents audit; no enclosing service transaction is claimed.

## Astra execution evidence

The captured focused production-source suite executed 5 tests: all passed, zero failed and zero skipped. Read the [captured output](evidence/crud-b07-astra-runtime.log) and [exact command and limits](evidence/results.json). Earlier check records remain preserved in the workspace.
