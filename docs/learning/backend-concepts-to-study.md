# Backend Concepts To Study

These are the backend ideas this repo is trying to teach, with pointers to where they show up.

## 1. actor context

What it means:

- a small identity object passed into backend workflows

Where to study:

- `src/modules/auth/auth.types.ts`
- `src/modules/auth/session.ts`

## 2. centralized RBAC

What it means:

- permission rules live in one reviewable place

Where to study:

- `src/modules/auth/permissions.ts`

## 3. service versus repository responsibilities

What it means:

- services decide what should happen
- repositories decide how to read/write it

Where to study:

- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`
- `src/modules/events/event.service.ts`
- `src/modules/events/event.repository.ts`

## 4. workflow state transitions

What it means:

- state changes should be deliberate and validated

Where to study:

- `src/modules/registrations/registration-policy.ts`
- `src/modules/registrations/registration.service.ts`

## 5. current state versus event history

What it means:

- one table stores what is true now
- another table stores what happened over time

Where to study:

- `Registration` vs `RegistrationStatusHistory`
- `Registration.checkedInAt` vs `CheckInLog`
- `AdminActionLog`

## 6. backend-owned metrics

What it means:

- important product metrics should be defined on the server

Where to study:

- `src/modules/reporting/reporting.service.ts`
- `src/components/dashboard/reporting-overview.tsx`

## 7. queueable side effects

What it means:

- expensive or operational side effects should be observable and retryable

Where to study:

- `NotificationJob` in `prisma/schema.prisma`
- `src/modules/notifications/job-runner.ts`

## 8. planned domain versus implemented UI

What it means:

- the schema can be ahead of the screens

Where to study:

- `StaffTask`
- `IncidentLog`
- `AttendeeNote`

That is a normal product engineering pattern when backend modeling comes before full UI coverage.
