# Prompt Patterns For This Repo

These examples are tied to the current codebase.

## Weak prompt

"Improve the event dashboard backend."

Why it is weak here:

- it does not say which dashboard
- it does not say which files own the behavior
- it does not define the business rule to protect

## Better prompt

"Review `src/modules/reporting/reporting.service.ts` and `src/modules/reporting/reporting.repository.ts`. Explain how attendance rate and session fill rate are calculated, and point out any incorrect assumptions."

## Strong prompt

"Update the attendee registration flow in this repo. Read `src/app/api/events/[eventId]/registrations/route.ts`, `src/modules/registrations/registration.service.ts`, `src/modules/registrations/registration.repository.ts`, and the relevant registration models in `prisma/schema.prisma`. Add logic so admins can manually create a confirmed registration that bypasses the public registration window but still writes `RegistrationStatusHistory`, `AdminActionLog`, and `NotificationJob`. Keep permission checks in the service layer and do not move business rules into React components. Then explain which docs must be updated."

## Good debugging prompt

"I think check-in is too permissive. Review `src/app/api/staff/check-ins/route.ts` and the `checkInAttendee` function in `src/modules/registrations/registration.service.ts`. Tell me exactly which statuses are allowed, where the permission is enforced, and what edge cases are still missing."

## Good learning prompt

"Teach me the registration workflow in this repo as if I were a junior engineer. Walk from the event page to the API route to the service to the repository to the Prisma models, and explain what each file owns."
