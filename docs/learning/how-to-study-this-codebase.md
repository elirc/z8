# How To Study This Codebase

If you read this repo from the UI inward, you will miss the real shape of the system.

Use this order instead.

## Step 1: understand the data model first

Read:

- `prisma/schema.prisma`
- `docs/architecture/domain-model.md`

Questions to answer:

- what are the main tables?
- which tables represent current state?
- which tables represent history or operational events?

## Step 2: understand identity and permissions

Read:

- `src/modules/auth/auth.types.ts`
- `src/modules/auth/permissions.ts`
- `src/modules/auth/session.ts`
- `docs/architecture/auth-permissions.md`

Questions to answer:

- what is an `ActorContext`?
- how does a cookie become a logged-in user?
- where is the real permission enforcement?

## Step 3: trace one complete workflow

Start with attendee registration.

Read:

- `src/app/events/[slug]/page.tsx`
- `src/components/events/registration-form.tsx`
- `src/app/api/events/[eventId]/registrations/route.ts`
- `src/modules/registrations/registration.schemas.ts`
- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration.repository.ts`

Questions to answer:

- where is request validation?
- where is duplicate-registration prevention?
- where is waitlist behavior decided?
- where are history and notifications written?

## Step 4: compare that workflow to another one

Next read staff check-in:

- `src/app/staff/check-in/page.tsx`
- `src/components/dashboard/check-in-form.tsx`
- `src/app/api/staff/check-ins/route.ts`
- `src/modules/registrations/registration.service.ts`

This helps you notice the repeated structure:

- UI starts the action
- route parses the request
- service enforces rules
- repository persists state

## Step 5: read the admin/reporting path

Read:

- `src/app/admin/page.tsx`
- `src/components/dashboard/reporting-overview.tsx`
- `src/app/api/reports/overview/route.ts`
- `src/modules/reporting/reporting.service.ts`
- `src/modules/reporting/reporting.repository.ts`

Questions to answer:

- what metrics are calculated on the server?
- why is React Query used here?
- where would reporting performance problems show up later?

## Step 6: only then read the smaller utilities

Read:

- `src/modules/shared/http.ts`
- `src/modules/shared/audit.service.ts`
- `src/lib/db.ts`
- `src/lib/env.ts`
- `src/lib/api-client.ts`

These files make more sense after you know the main flows they support.
