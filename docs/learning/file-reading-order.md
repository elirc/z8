# File Reading Order

This is the most practical file-by-file reading path for a junior dev.

Each entry says what to look for and which lines matter most. Line numbers were checked against the current code. If you only have an hour, read passes 2 and 3; that is where most of the rules live.

## Pass 1: understand the persistent model

1. `prisma/schema.prisma`
   - Look for: the enums at lines 10-90, then `Registration` (227-248), `RegistrationSession` (250-259), `RegistrationStatusHistory` (261-273), `CheckInLog` (275-291).
   - Ask: which tables hold current state and which hold history?
2. `docs/architecture/domain-model.md`
   - Look for: the "Which invariants the code actually enforces" table at the end.

## Pass 2: understand auth and actor context

3. `src/modules/auth/auth.types.ts`
   - `ActorContext` (lines 3-10) is what every service receives. `Permission` (18-32) is the full list of 14 permission strings.
4. `src/modules/auth/permissions.ts`
   - The role table (7-35), `can` (37-39), `assertPermission` (41-45). Note which permissions every role shares.
5. `src/modules/auth/session.ts`
   - `hashToken` (13-17), `createUserSession` (39-54), `getSessionContext` (74-95), `requireActor` (97-105).
6. `src/modules/auth/auth.service.ts`
   - `loginWithPassword` (11-38): note that an unknown email returns before bcrypt runs.

## Pass 3: understand the main attendee workflow

7. `src/app/api/events/[eventId]/registrations/route.ts`
   - The whole route is lines 12-36. Order: `requireActor`, params, body, service, response.
8. `src/modules/registrations/registration.schemas.ts`
   - `createRegistrationSchema` allows up to 5 session IDs (3-5). `registrationStatusUpdateSchema` (7-11) takes `currentStatus` from the client; remember that for pass 5.
9. `src/modules/registrations/registration.service.ts`
   - `decideRegistration` (43-66) is pure; read it first. Then `createRegistration` (73-156, including the unknown-session guard at 109-111), `updateRegistrationStatus` (158-192), `checkInAttendee` (194-247), and the wiring at 256-264.
10. `src/modules/registrations/registration.repository.ts`
    - `findEventForRegistration` (5-29) loads only `CONFIRMED`/`CHECKED_IN` registrations and `RESERVED` session rows, which is how counts are computed. `createRegistration` (40-71) is one nested write.
11. `src/modules/registrations/registration-policy.ts`
    - The transition table (5-11). Count the arrows: 8 allowed transitions out of 25 possible pairs.

## Pass 4: understand the event-facing side

12. `src/modules/events/event.service.ts`
    - `listPublicEvents` (13-30), the two detail functions (32-76 and 78-122, nearly identical), `getAdminEventDashboard` (164-184).
13. `src/modules/events/event.repository.ts`
    - Compare the `where` in `listPublishedEvents` (7-11) with `findPublicEventById` (28-29). Only the list filters by status.
14. `src/app/page.tsx`
    - Server component calling the service directly (line 10), with `.catch(() => [])`.
15. `src/app/events/[slug]/page.tsx`
    - Loads by slug (16), renders `RegistrationForm` with session options (50-56).
16. `src/components/events/event-list.tsx`
    - Pure presentation. The empty state (10-21) explains the "no database" case.
17. `src/components/events/registration-form.tsx`
    - Local checkbox state (17), mutation (18-27). No sign-in handling.

## Pass 5: understand internal ops and reporting

18. `src/app/api/staff/check-ins/route.ts`
    - 15 lines. The body is passed straight to the service (line 10).
19. `src/app/api/reports/overview/route.ts`
    - `requireActor` then `getOverviewReport`; the permission is in the service.
20. `src/modules/reporting/reporting.service.ts`
    - Six metrics in one return (14-63). Write down each denominator.
21. `src/modules/reporting/reporting.repository.ts`
    - One query loading every event, registration, session selection and speaker link for the organization (5-33). Think about how this grows.
22. `src/app/admin/page.tsx`
    - Session check (9-19), dashboard call (21), then `<ReportingOverview />` (61).
23. `src/components/dashboard/check-in-form.tsx`
    - Sends `{ eventId, code }` only (20).
24. `src/components/dashboard/reporting-overview.tsx`
    - Renders four of the six metrics. Which two are missing?

Also read in this pass (not in the original list): `src/app/api/admin/registrations/[registrationId]/status/route.ts`, the only way to change a registration's status other than check-in.

## Pass 6: understand supporting infrastructure

25. `src/modules/shared/http.ts`
    - `AppError` (4-13), `parseJsonBody` (15-27), `apiError` (46-58). This file decides every error status in the app.
26. `src/modules/shared/audit.service.ts`
    - 20 lines; one `create` call.
27. `src/modules/notifications/job-runner.ts`
    - `processDueNotificationJobs` (50-94). Ask what happens if two runs overlap.
28. `src/modules/uploads/upload.service.ts`
    - `buildMockUploadPlan` (3-16). Ask what file names it accepts.
29. `src/tests/registrations/registration.service.test.ts`
    - How the injected repository is faked with `vi.fn()`. Note the hard-coded 2026 registration window.

Optional extras once the above make sense: `src/lib/env.ts` (defaults for secrets), `src/lib/api-client.ts` (error shape), `src/app/api/internal/jobs/run-due/route.ts` (header secret), `prisma/seed.ts` (prints, does not insert).

## What not to do

Do not start by reading every React component or every route alphabetically.

That makes the project feel more random than it really is.

## Self-check after each pass

| After pass | You should be able to say |
| --- | --- |
| 1 | why `RegistrationSession` has its own `status` |
| 2 | what is in the cookie and what is in `UserSession` |
| 3 | every status code `createRegistration` can return, and which line throws each |
| 4 | why a draft event can be opened by slug |
| 5 | why attendance rate counts cancelled registrations in its denominator |
| 6 | what `apiError` returns for a Prisma unique-constraint error |

If you cannot, re-read the lines listed for that pass before moving on.
