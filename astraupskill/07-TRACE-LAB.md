# Trace lab

Use this table as a debugger's notebook. Follow the actual service in [registration.service.ts](../src/modules/registrations/registration.service.ts) and compare each row with the call arrays in the runtime test.

| Step | Input or state | Service action | Observable result |
| --- | --- | --- | --- |
| 1 | actor `u1`, event `e1` | `assertPermission` runs | request may continue |
| 2 | event sessions `[s1]`, request `[s1]` | set and filter produce one row | cardinalities match |
| 3 | matching cardinality | `decideRegistration` evaluates capacity | `CONFIRMED` or `WAITLISTED` |
| 4 | confirmed decision | repository create runs | one registration payload |
| 5 | created registration | notification and audit run | one call to each |
| 6 | event sessions `[s1]`, request `[missing]` | filter produces zero rows | mismatch raises 422 |
| 7 | rejected request | control flow exits before create | no notification or audit |
| 8 | event sessions `[s1]`, request `[s1,missing]` | one known row versus two unique IDs | same 422 boundary |

The useful observation is not merely the exception. It is the absence of downstream calls. If a future refactor moves the guard after `createRegistration`, the trace exposes the regression even if the endpoint still returns an error. The trace also shows what is not observed: Prisma SQL, transaction boundaries, and notification worker delivery. Label those as unverified rather than inferring them from the in-memory arrays.

