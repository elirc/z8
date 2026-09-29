# Where Manual Coding Matters Most In This Repo

These are the places where you should slow down and think for yourself even if AI helps.

## 1. `prisma/schema.prisma`

Why:

- schema choices affect everything above them
- bad names and bad relationships spread through the whole codebase

## 2. `src/modules/auth/**`

Why:

- auth bugs create false confidence
- permission mistakes are easy to miss in UI testing

## 3. `src/modules/registrations/registration.service.ts`

Why:

- this is the core business workflow
- small mistakes change product behavior in important ways

## 4. `src/modules/registrations/registration-policy.ts`

Why:

- status transitions are business rules, not implementation details

## 5. `src/modules/reporting/reporting.service.ts`

Why:

- metrics definitions often look simple but can be semantically wrong

## 6. any code that should write history or audit data

Examples:

- `RegistrationStatusHistory`
- `CheckInLog`
- `AdminActionLog`
- `NotificationJob`

Why:

- these writes are easy to forget
- the bug may not show up until ops or support needs the missing history later
