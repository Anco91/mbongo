# Handoff — month-preparation — 2026-11-29 14:06

Sub-spec: `openspec/changes/month-preparation/frame.md` · Handoff: `docs/handoffs/20261129-1406-month-preparation.md` · Rules: SES-1..5

## Trigger

Sub-spec delivered by the Executor (pushed, no PR yet).

## Done

- Frame tasks 1.1 → 4.1 implemented in `4cb9e42`: domain rules, plan split, service 422, controller 400, recap on `computeMonthPlan`, `handleFinish` (error text, start balances, `/?month=`), dashboard month in the URL, card current + next month, invalidations, registry rows.
- Branch `claude/change-d-month-preparation-qf8blg` (the change-C branch was merged into it first).

## Left

1. Review (other model family).
2. PR and merge on green (human request needed for the PR).
3. Advisor updates `specs/current/monthly-budget/spec.md` (SPEC-2/3), archives, sets row 56 `done`.

## Decisions

- None outside the design. Frame followed as written; no locked test touched, no test added.

## Files touched

- `packages/shared/src/domain/month-preparation.ts`, `lib/calculation/month-journey.ts`, `schemas/monthly-budget.ts` — modified
- `apps/web/src/server/monthly-budgets/*` (service, controller) — modified
- `apps/web/src/components/budget/{budget-view,steps/recap-step}.tsx`, `components/dashboard/{dashboard-content,cards/budget-preparation-card}.tsx` — modified
- `apps/web/src/hooks/{use-monthly-budget,use-incomes,use-month-start-balances}.ts` — modified
- `ARCHITECTURE.md`, `openspec/changes/month-preparation/tasks.md` — modified

## Tests

`test-lock.sh` exit 0. `npx jest` in apps/web: 87 suites, 943 tests green (29 in the three locked files). `npm run typecheck` and `npm run lint` green (needed `npm install` and `prisma generate` in this container). UI not run in a browser.

## Blockers / risks

- `openspec validate` not run (CLI unavailable).
- Dashboard setter in `dashboard-content.tsx` wraps the nuqs promise with `void` (lint rule); month cursor and swipe now write the URL.
- Open nit from change C: `_count ?? {}` in `account.service.ts`.

## Next action

Reviewer checks the diff of `4cb9e42` against the Frame and the spec delta.

## Resume block

```
NEXT SESSION
Role: reviewer
Read: AGENTS.md, ARCHITECTURE.md, docs/handoffs/20261129-1406-month-preparation.md
Sub-spec: openspec/changes/month-preparation/frame.md (master: specs/SPEC_MASTER.md, row 56)
First action: review the diff of 4cb9e42 against the Frame and the monthly-budget spec delta.
Stop: none
```
