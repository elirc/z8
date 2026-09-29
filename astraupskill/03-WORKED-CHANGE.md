# Worked change

Before the change, selection was permissive:

```ts
const selectedSessions = event.sessions
  .filter((session) => input.sessionIds.includes(session.id))
  .map((session) => ({ sessionId: session.id, capacity: session.capacity, reservedCount: session.registrations.length }));
```

For `['s1', 'missing']`, this produced one row and continued to `createRegistration`. The caller could not tell whether the missing session was ignored or intentionally omitted. The new code makes the request domain explicit:

```ts
const selectedSessionIds = new Set(input.sessionIds);
const selectedSessions = event.sessions
  .filter((session) => selectedSessionIds.has(session.id))
  .map((session) => ({ sessionId: session.id, capacity: session.capacity, reservedCount: session.registrations.length }));
if (selectedSessions.length !== selectedSessionIds.size) {
  throw new AppError("One or more requested sessions were not found", 422);
}
```

The guard is placed after the event and existing-registration reads but before `decideRegistration`, confirmation code creation, repository creation, notification enqueue, and audit. That placement matters: a rejected request must not reserve capacity or emit a success trail. The five executable cases in [registration-session-selection.test.mjs](../tests/registration-session-selection.test.mjs) inspect those call arrays directly. The test does not prove a database rollback; no database write is attempted in the rejected paths, which is the narrower claim supported by the evidence.

