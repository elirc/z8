# How To Review This Codebase

If you are reviewing a change in this repo, use this order.

## 1. review auth and permissions first

Main files:

- `src/modules/auth/permissions.ts`
- `src/modules/auth/session.ts`
- relevant route handler

Questions:

- can the wrong actor reach this code?
- is the permission check in the service, not only the UI?

## 2. review workflow rules next

Main files:

- `src/modules/registrations/registration.service.ts`
- `src/modules/registrations/registration-policy.ts`
- `src/modules/events/event.service.ts`

Questions:

- can this code create an impossible state?
- are transitions explicit?
- does the code handle the unhappy path clearly?

## 3. review persistence and history

Main files:

- repository file for the feature
- `prisma/schema.prisma`
- `src/modules/shared/audit.service.ts`

Questions:

- is the right table being written?
- is history or audit data missing?
- is current state being confused with event history?

## 4. review the route boundary

Main files:

- feature `route.ts`
- feature `*.schemas.ts`
- `src/modules/shared/http.ts`

Questions:

- are params and body validated?
- is error handling clear?
- is the route too smart?

## 5. review the UI last

Questions:

- does the UI match backend behavior?
- is the component mostly presentation and interaction state?
- would the system still be safe if someone bypassed the UI?

## Signs of a weak change in this repo

- Prisma queries added directly in page components
- permission checks only in React
- route handlers growing into workflow engines
- missing `RegistrationStatusHistory`, `CheckInLog`, or `AdminActionLog` writes for important actions
- reporting math moved into client components
