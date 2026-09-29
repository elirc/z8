# Future Risks

This file is here so a junior dev can see how stronger engineers think beyond the current happy path.

## Risk 1: registration capacity is not truly concurrency-safe yet

Where to look:

- `src/modules/registrations/registration.service.ts`

What the current code does:

- reads counts
- decides confirmed vs waitlisted
- writes the registration

What the future risk is:

- two requests at the same time could both see available capacity

What a stronger future implementation would likely add:

- transaction boundaries
- row locking or another concurrency strategy
- clearer handling of oversubscription races

## Risk 2: auth is educational, not production-hardened

Where to look:

- `src/modules/auth/session.ts`
- `src/modules/auth/auth.service.ts`

What is missing:

- password reset
- MFA
- session management UI
- stronger secrets handling and rotation
- deeper abuse protection

## Risk 3: reporting is computed from transactional reads

Where to look:

- `src/modules/reporting/reporting.repository.ts`
- `src/modules/reporting/reporting.service.ts`

Why this may become a problem:

- as event volume grows, live aggregate queries may become expensive

Likely future directions:

- precomputed summaries
- event-level reporting tables
- cached analytics snapshots

## Risk 4: uploads are only planned, not truly integrated

Where to look:

- `src/modules/uploads/upload.service.ts`
- `src/app/api/uploads/presign/route.ts`

Why this matters:

- file handling has trust-boundary problems
- content type validation and malware scanning matter
- object storage consistency matters

## Risk 5: async jobs need stronger idempotency rules

Where to look:

- `src/modules/notifications/job-runner.ts`
- `NotificationJob` in `prisma/schema.prisma`

Current strength:

- jobs are at least explicit and observable

Current gap:

- repeated delivery and retry behavior are not hardened

## Risk 6: some schema areas are modeled ahead of full UI support

Examples:

- `StaffTask`
- `IncidentLog`
- `AttendeeNote`

Why this is okay:

- the domain is being modeled deliberately

What to watch:

- docs and UI should eventually catch up so those models do not become dead weight
