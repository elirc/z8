# Learning Guide

This folder is for understanding this codebase as a junior developer.

The goal is not to give generic career advice. The goal is to help you read this repo without getting lost.

Read these files in order:

1. `how-to-study-this-codebase.md`
2. `file-reading-order.md`
3. `how-to-review-this-codebase.md`
4. `backend-concepts-to-study.md`
5. `pr-slices.md`
6. `build-journal.md`

## What this folder should help you answer

- where should I start reading?
- which files own the real business logic?
- which rules are important versus incidental?
- how would a stronger engineer review this code?
- what parts are implemented versus just designed?

## What each file is for

| File | Use it when | It gives you |
| --- | --- | --- |
| `how-to-study-this-codebase.md` | day 1 | a six-step reading path plus a Goal / **Check** exercise ladder |
| `file-reading-order.md` | you want a numbered file list | 29 files in order, each with what to look for and the key lines |
| `how-to-review-this-codebase.md` | you are reviewing a change | review order, verified examples of each failure, debugging scenarios |
| `backend-concepts-to-study.md` | you want the "why" | eight backend concepts, each tied to exact lines and a self-check question |
| `pr-slices.md` | you want to see how the code could ship in reviewable pieces | four PRs and what a reviewer should have caught in each |
| `build-journal.md` | you want to know what is real and what is a stand-in | the build slices and the verified state of each |

## Before you start: what you can and cannot run

- You **cannot** run the app as committed. There is no `node_modules`, no `.env.example`, no migration, and `vitest`, `prisma` and `tsx` are missing from `package.json`. The root `README.md` lists the steps to fix that.
- You **can** read every flow end to end. The code is complete enough that every route, service and repository call resolves to real code.
- You **can** test the pure rules without installing anything. `docs/architecture/testing-strategy.md` explains how to copy the transition table, permission matrix and capacity decision into a plain `.mjs` file and run them with `node --test`, and lists the result each test should produce.

## A one-week plan

| Day | Read | Do |
| --- | --- | --- |
| 1 | `prisma/schema.prisma`, `docs/architecture/domain-model.md` | draw the `Registration` / `RegistrationSession` / `RegistrationStatusHistory` / `CheckInLog` relationships from memory |
| 2 | `src/modules/auth/**`, `docs/architecture/auth-permissions.md` | fill in the permission matrix yourself, then compare |
| 3 | the registration route, service and repository | write down every `AppError` the service can throw and its status code (there are three in `createRegistration`: 404, 409, 422, plus the 403 from `assertPermission` and the 401 and 400 from the route) |
| 4 | check-in and status override | explain why repeat check-ins succeed and why the override can skip the transition table |
| 5 | reporting and the admin page | explain why the two halves of `/admin` can show different "confirmed" numbers |
| 6 | `docs/architecture/future-risks.md` | pick one verified defect and write the fix plan plus a test that fails today |
| 7 | `pr-slices.md`, `how-to-review-this-codebase.md` | review your own day-6 plan with the checklist |

## How to tell you understood the repo

You are ready to change code here when you can answer these without looking:

1. Which single function decides `CONFIRMED` versus `WAITLISTED`, and what two numbers does it compare?
2. Which file maps an `AppError` to an HTTP response, and what happens to an error that is not an `AppError`?
3. Which role can override registration statuses but cannot see reports?
4. What is stored in the session cookie, and what is stored in the database?
5. Which table would you query to find who checked an attendee in?

Answers: `decideRegistration` (`registration.service.ts:43-66`) comparing `reserved` with `total`; `shared/http.ts:46-58`, which returns 500 for anything else; `EVENT_STAFF`; a random 64-hex-character token in the cookie and its salted SHA-256 hash in `UserSession.sessionToken`; `CheckInLog.checkedInById`.
