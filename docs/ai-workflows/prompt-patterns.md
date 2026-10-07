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

## What a correct answer to the debugging prompt looks like

Use this to judge the assistant. For the check-in prompt above, a correct answer says:

- allowed statuses are `CONFIRMED` and `CHECKED_IN` (`registration.service.ts:210`)
- permission is `checkin:write`, enforced in the service (line 202), held by staff and admin
- missing edge cases include: repeat scans succeed silently and add another `CheckInLog`; `sessionId` is not validated against the event or the attendee's reservations; the status update and the log insert are not in one transaction; the event's own status (`DRAFT`, `CANCELLED`) is never checked

If the answer says check-in uses `assertRegistrationStatusTransition`, it is wrong; check-in has its own status check.

## Prompts aimed at the verified defects

Each prompt targets a defect listed in `docs/architecture/future-risks.md`. They are good practice because you can check the answer against the doc.

**Status override (risk 7):**
"In `src/modules/registrations/registration.service.ts`, `updateRegistrationStatus` calls `assertRegistrationStatusTransition(input.currentStatus, input.nextStatus)`. Where does `currentStatus` come from? Show me a request that moves a `CHECKED_IN` registration to `CANCELLED`. Then propose the smallest fix and the test that fails before it."

**Overbooking (risk 8):**
"Lines 82-124 of `registration.service.ts` read capacity and then insert. Describe the race step by step for two concurrent requests and one remaining seat. Propose a Prisma-compatible fix and say which lines move into the transaction."

**Admin dashboard exposure (risk 9):**
"List every role that passes `assertPermission(actor, \"event:read\")` using `src/modules/auth/permissions.ts`. Then tell me who can call `GET /api/admin/events`."

**Error mapping (risk 14):**
"Given `src/modules/shared/http.ts`, what status does a Prisma unique-constraint error get? Write an `apiError` change that maps P2002, P2003 and P2025, and list which routes it affects."

## Anti-patterns seen with this kind of repo

- "Add tests for everything." The assistant will snapshot current behavior, including bugs.
- "Make registration production-ready." Too broad; it will add rate limiting, queues and logging while missing the transaction.
- "Fix the auth." There is no single auth bug; name the file and the behavior.
- Asking for a fix without asking for the failing test first. You lose the proof that the fix did anything.

## Prompt template

"Context: [files]. Facts: [bullets from `README.md` in this folder]. Current behavior: explain [function] with line numbers. Change: [one rule]. Constraints: keep permission checks in services, keep Prisma calls in repositories, do not edit [files]. Deliver: the failing test, the change, and the list of docs that mention this behavior."
