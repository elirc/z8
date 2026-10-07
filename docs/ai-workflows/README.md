# AI Workflows For This Repo

This folder is only about using AI with this codebase.

If a document here does not help you understand or change this repository, it should not exist.

Good uses of AI in this repo:

- tracing a feature across route, service, repository, and schema files
- summarizing what changed in a workflow
- suggesting missing edge cases in registration or check-in logic
- helping draft tests for specific backend rules

Bad uses of AI in this repo:

- asking for vague architecture advice without showing the current files
- asking for generic "enterprise patterns"
- letting AI rewrite auth or workflow logic without manual review

## Files in this folder

| File | Read it when |
| --- | --- |
| `context-engineering.md` | you are about to paste files into a prompt and want the minimal set |
| `prompt-patterns.md` | you want example prompts at weak, better and strong levels for this repo |
| `review-checklists.md` | you are asking AI to review a change, per area |
| `reusable-skills.md` | you keep asking the same kind of question and want a template |
| `one-agent-vs-subagents.md` | you are deciding whether to split work across agents |
| `where-manual-coding-matters-most.md` | you need to know which files to never accept AI output for without reading every line |
| `decision-journal.md` | you want the reasoning behind how AI is used here |

## Facts an AI assistant gets wrong about this repo unless you say so

Paste the relevant ones into your prompt. Each is verified against the code.

- Dependencies are not installed, and `vitest`, `prisma` and `tsx` are not even in `package.json`. An assistant that "runs the tests" is guessing.
- There is no `.env.example` and no `prisma/migrations/`.
- `prisma/seed.ts` does not insert rows.
- There is no `middleware.ts`; every route authenticates itself with `requireActor()`.
- The status override route trusts the client's `currentStatus` (`registration.service.ts:168`). An assistant asked to "add a new status" will usually copy that pattern.
- `event:read` is held by every role, including attendees.
- Prisma errors become HTTP 500 (`shared/http.ts:54-57`).

## A safe default loop

1. Give the assistant the files from `context-engineering.md` for the area you are touching.
2. Ask it to explain the current behavior with line numbers **before** proposing a change.
3. Check two or three of its line references yourself. If any are wrong, stop and correct the context.
4. Ask for the change plus the test that proves it.
5. Review by hand anything listed in `where-manual-coding-matters-most.md`.
6. Ask a fresh session to check `docs/` for drift against your change.
