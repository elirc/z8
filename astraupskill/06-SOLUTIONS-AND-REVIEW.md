# Solutions and review rubric

Exercise 1 solution: `['s1']` selects one row; `['s2','s2']` becomes one unique ID and selects one row; `['s1','gone']` selects one known row against two unique requested IDs and raises 422. All rejected cases should have zero create, notification, and audit calls. If a reviewer expects duplicate IDs to represent quantity, that is a product requirement conflict and should be resolved before code changes.

Exercise 2 solution: an event with no sessions rejects any nonempty request because selected length is zero while the requested set has positive cardinality. The lab should assert the service rejects before `createRegistration`. Empty input is currently accepted and produces no session selections; preserving that behavior is safe only if event registration without a session is a supported product state. The correct review comment asks for an explicit policy rather than guessing.

Exercise 3 solution: a duplicate rejection would compare `input.sessionIds.length` with `selectedSessionIds.size` and throw before event selection, using a message that explains repeated IDs. That is a new contract and needs a migration of clients, so it is outside this bounded fix. Reviewers should check error placement, side-effect ordering, cross-event ownership, and whether the repository still supplies authoritative rows.

A senior review also records limits: the VM tests do not run Prisma, verify database uniqueness, simulate two concurrent requests, or deliver notifications. They do verify the actual service's decision and its no-write-before-error ordering.

