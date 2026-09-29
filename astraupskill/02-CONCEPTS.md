# Concepts: request identity and owned rows

A CRUD request contains two different kinds of truth. The input says what the caller selected; the database read says what the event currently owns. The old implementation used `filter(input.sessionIds.includes(session.id))`, which answered “which requested rows happen to be present?” It never answered “were all requested rows present?” That distinction matters because silently dropping a deleted or foreign session changes the meaning of the write while still returning success.

The staged code builds `selectedSessionIds` with `new Set(input.sessionIds)`. Set cardinality intentionally treats repeated IDs as one logical selection. It then selects only event sessions whose IDs occur in that set. The guard compares the number of known rows with the number of unique requested IDs. A mismatch produces `AppError` status 422, before confirmation code generation and before repository creation. The source is [here](../src/modules/registrations/registration.service.ts), and the exact expected error boundary is asserted by the lab.

This is an ownership check, not authorization by itself. `findEventForRegistration` scopes sessions through the event relation, while `assertPermission` checks the actor's operation permission. The change does not solve capacity races, duplicate registration races, or notification retries. A database transaction and unique constraint remain necessary for those properties. The course therefore distinguishes a deterministic service precondition from persistence guarantees that the VM lab cannot observe.

