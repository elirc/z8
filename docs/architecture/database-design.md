# Database Design

This file explains why the Prisma schema looks the way it does and how it supports the code.

## Where the database shape lives

- `prisma/schema.prisma`

That file is the real source of truth for the persistent model.

## Main design choices

### 1. current-state tables plus history/log tables

Examples:

- current state: `Registration`
- history: `RegistrationStatusHistory`
- event log: `CheckInLog`
- admin audit: `AdminActionLog`

Why this matters:

- operational systems need to answer "what happened?" not only "what is true right now?"

### 2. explicit join tables where the relationship has meaning

Examples:

- `EventSessionSpeaker`
- `RegistrationSession`

These are not just many-to-many shortcuts.

They matter because:

- session selection has its own status
- speaker/session relationships may gain more metadata later

### 3. queue state lives in the relational model too

Example:

- `NotificationJob`

Why:

- async work should be inspectable
- retries and failures need a durable place to live

## How schema decisions support current code

### Registration workflow

Relevant models:

- `Event`
- `EventSession`
- `Registration`
- `RegistrationSession`
- `RegistrationStatusHistory`

Relevant code:

- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`

Why the schema works for this flow:

- it supports one registration per attendee per event
- it supports event-level and session-level capacity decisions
- it stores both current status and status history

### Check-in workflow

Relevant models:

- `Registration`
- `CheckInLog`

Why not only `checkedInAt` on the registration:

- staff may need multiple check-in records over time
- session-level and event-level check-ins are different
- actor identity belongs on the log event

### Admin and reporting workflow

Relevant models:

- `Event`
- `Registration`
- `EventSession`
- `EventSessionSpeaker`

Relevant code:

- `src/modules/reporting/reporting.repository.ts`
- `src/modules/reporting/reporting.service.ts`

Why this matters:

- reports are aggregations over the transactional tables
- the schema needs enough structure to compute rates and counts clearly

## Tables that are designed ahead of UI

Some models are in the schema before they have full UI coverage:

- `StaffTask`
- `IncidentLog`
- `AttendeeNote`
- `UploadAsset`

This is not waste.

It reflects a real product engineering habit:

- model the operational domain early
- add UI slices over time

## Important constraints to notice

- `Event.slug` is unique
- `Registration.confirmationCode` is unique
- `Registration` has a unique `(eventId, attendeeId)` pair
- `NotificationJob` is queryable by status and due time

These constraints are part of the backend design, not just schema trivia.
