# One Agent vs Subagents In This Repo

For this codebase, one main agent is usually enough.

Why:

- auth, registration, reporting, and schema decisions are tightly connected
- most important changes touch overlapping files
- too many parallel agents would fragment the domain context

## When one agent is the right choice

Use one agent for:

- registration workflow changes
- auth/permission changes
- schema changes
- reporting definition changes
- docs updates tied to backend code

Why:

- these changes need one coherent mental model

## When a second agent can help

A second agent can be useful for narrow tasks such as:

- mapping which files a feature touches
- drafting tests for an already-stable service file
- reviewing whether docs still match code after a change

Example:

- main agent updates `registration.service.ts`
- second agent checks `docs/architecture/data-flow.md` and `docs/learning/file-reading-order.md` for drift

## When subagents are a bad fit here

- changing `prisma/schema.prisma` and feature services at the same time
- changing auth and route handlers in parallel without shared context
- editing the same docs from multiple threads
