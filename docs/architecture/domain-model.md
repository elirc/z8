# Domain Model

This file explains what each major model means in the product and where it shows up in the code.

## Core organizational models

### `Organization`

Purpose:

- top-level owner of all data in this single-tenant build

Why it exists even in a one-org demo:

- it keeps the schema ready for future multi-organization expansion
- it forces the code to think about data ownership early

### `User`

Purpose:

- represents any authenticated actor

Current roles:

- `PUBLIC_ATTENDEE`
- `SPEAKER`
- `EVENT_STAFF`
- `ORGANIZER_ADMIN`

Where it matters in code:

- auth lookup in `src/modules/auth/auth.repository.ts`
- actor context construction in `src/modules/auth/session.ts`
- permission checks in `src/modules/auth/permissions.ts`

### `SpeakerProfile`

Purpose:

- stores speaker-specific public profile data

Why this is separate from `User`:

- not every speaker needs a normal product login
- speaker bio/headshot data has different concerns than auth data

## Event and scheduling models

### `Event`

Purpose:

- the main thing attendees register for and staff operate

Important fields:

- publication status
- registration window
- attendee capacity
- start/end dates
- venue/location

Where it matters in code:

- public listing and detail pages in `src/modules/events/event.service.ts`
- registration capacity checks in `src/modules/registrations/registration.service.ts`
- admin dashboard summaries in `src/modules/events/event.service.ts`

### `EventSession`

Purpose:

- a specific session inside an event, such as a workshop or panel

Important fields:

- session type
- room
- time window
- session-level capacity

What junior engineers often miss:

- event capacity and session capacity solve different problems
- a person can be confirmed for the event and still waitlisted for a specific session

### `EventSessionSpeaker`

Purpose:

- join table between sessions and speakers

Why it exists:

- a session can have many speakers
- a speaker can appear in many sessions

## Registration and attendance models

### `Registration`

Purpose:

- one attendee's enrollment in one event

Important fields:

- `status`
- `confirmationCode`
- `qrCodePayload`
- `checkedInAt`
- optional override/staff notes

Where it matters in code:

- creation in `src/modules/registrations/registration.service.ts`
- check-in in `src/modules/registrations/registration.service.ts`
- attendee self-view in `src/app/my/registrations/[registrationId]/page.tsx`

### `RegistrationSession`

Purpose:

- records which sessions an attendee selected for an event

Why it matters:

- session reservations need their own status
- an attendee can be confirmed for the event but waitlisted at the session level

### `RegistrationStatusHistory`

Purpose:

- immutable-ish log of registration state changes

Why it exists:

- current status alone does not explain how an attendee got there
- staff overrides and operational mistakes are much easier to debug when history exists

### `CheckInLog`

Purpose:

- records actual check-in actions

Why it is not just a flag on `Registration`:

- operations teams care about who checked someone in, when, and for what scope
- check-in is an event, not just a state

## Operations models

### `StaffTask`

Purpose:

- operational task tracking for an event

Current state in the repo:

- represented in the schema and creation service
- not yet fully exposed in UI pages

### `IncidentLog`

Purpose:

- records onsite issues or attendee incidents

Current state in the repo:

- represented in the schema and creation service
- designed for future event-specific ops pages

### `AttendeeNote`

Purpose:

- internal notes on attendees that should stay separate from public attendee-facing state

Why it matters:

- staff often need context that should not mutate official registration data

### `AdminActionLog`

Purpose:

- general audit trail for internal actions

Where it matters in code:

- written through `src/modules/shared/audit.service.ts`
- used by registration, events, and operations services

## Async and file models

### `UploadAsset`

Purpose:

- metadata record for uploaded banners, headshots, and attachments

Current state:

- the repo includes upload planning logic in `src/modules/uploads/upload.service.ts`
- real object storage wiring is intentionally not implemented

### `NotificationJob`

Purpose:

- queue table for operational side effects such as confirmations and reminders

Where it matters in code:

- jobs are enqueued during registration workflows
- due jobs are processed in `src/modules/notifications/job-runner.ts`

## Invariants worth remembering

- one attendee may only have one registration per event
- registration status changes should be explicit and reviewed
- session selections have their own status separate from event registration
- staff/admin overrides must leave traces
- operational workflows should create logs, not silent state changes
