# File Reading Order

This is the most practical file-by-file reading path for a junior dev.

## Pass 1: understand the persistent model

1. `prisma/schema.prisma`
2. `docs/architecture/domain-model.md`

## Pass 2: understand auth and actor context

3. `src/modules/auth/auth.types.ts`
4. `src/modules/auth/permissions.ts`
5. `src/modules/auth/session.ts`
6. `src/modules/auth/auth.service.ts`

## Pass 3: understand the main attendee workflow

7. `src/app/api/events/[eventId]/registrations/route.ts`
8. `src/modules/registrations/registration.schemas.ts`
9. `src/modules/registrations/registration.service.ts`
10. `src/modules/registrations/registration.repository.ts`
11. `src/modules/registrations/registration-policy.ts`

## Pass 4: understand the event-facing side

12. `src/modules/events/event.service.ts`
13. `src/modules/events/event.repository.ts`
14. `src/app/page.tsx`
15. `src/app/events/[slug]/page.tsx`
16. `src/components/events/event-list.tsx`
17. `src/components/events/registration-form.tsx`

## Pass 5: understand internal ops and reporting

18. `src/app/api/staff/check-ins/route.ts`
19. `src/app/api/reports/overview/route.ts`
20. `src/modules/reporting/reporting.service.ts`
21. `src/modules/reporting/reporting.repository.ts`
22. `src/app/admin/page.tsx`
23. `src/components/dashboard/check-in-form.tsx`
24. `src/components/dashboard/reporting-overview.tsx`

## Pass 6: understand supporting infrastructure

25. `src/modules/shared/http.ts`
26. `src/modules/shared/audit.service.ts`
27. `src/modules/notifications/job-runner.ts`
28. `src/modules/uploads/upload.service.ts`
29. `src/tests/registrations/registration.service.test.ts`

## What not to do

Do not start by reading every React component or every route alphabetically.

That makes the project feel more random than it really is.
