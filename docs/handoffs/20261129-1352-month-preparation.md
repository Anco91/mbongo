# Handoff — month-preparation — 2026-11-29 13:52

Sub-spec: `openspec/changes/month-preparation/frame.md` · Handoff: `docs/handoffs/20261129-1352-month-preparation.md` · Rules: SES-1..5

## Trigger

Advisor part delivered (change proposed, tests locked, pushed). The Executor starts next.

## Done

- Change `month-preparation` (audit change D: B1, B3, B4, B6, M+1 entry; B2 decided) proposed: proposal, design, spec delta `monthly-budget`, tasks, frame (`ready`).
- Tests locked at `8adcf71`: 21 red, 8 green guards. `test-lock.sh` passes.
- Stubs: `packages/shared/src/domain/month-preparation.ts`, plan split zeros in `month-journey.ts`, `prepare(month, now)` stub in the service.
- Master row 56 added. Branch `claude/change-c-transfer-integrity-36q2n4` pushed, no PR yet.

## Left

1. Executor implements the Frame (tasks 1.1 → 4.1), tier medium (`agents-fw-executor`).
2. Review (other model family), then PR and merge on green.
3. Advisor updates `specs/current/monthly-budget/spec.md` (SPEC-2/3) from the delta, then archive and set row 56 `done`.

## Decisions

- B2 not a bug: past-month reconstruction is intended; guard test only (design.md).
- Start balances recorded only for a started month; future month keeps floating (design.md).
- Dashboard month moves to the URL `?month=` so « Terminer » can land on the prepared month.
- Entry narrowed to current + next month; window ±12 months for the prepare route.

## Files touched

- `openspec/changes/month-preparation/*` — created
- `packages/shared/src/domain/month-preparation.ts` — created (stub)
- `packages/shared/src/index.ts`, `lib/calculation/month-journey.ts`, `apps/web/src/server/monthly-budgets/monthly-budget.service.ts` — modified (stubs)
- `apps/web/__tests__/month-preparation.test.ts`, `month-preparation.service.test.ts`, `scenarios/month-plan-totals.test.ts` — created (locked)
- `specs/SPEC_MASTER.md` — row 56

## Tests

`cd apps/web && npx jest __tests__/month-preparation __tests__/scenarios/month-plan-totals` → 21 failed, 8 passed (expected). Typecheck green; lint green after prettier fix. `npm install` was needed in this container.

## Blockers / risks

- `openspec validate` not run (CLI unavailable). The previous handoff `20261129-1325-account-integrity.md` was merged as an unfilled template; its content lives in the PR #121 summary.
- Open nit from change C: `_count ?? {}` in `account.service.ts`.

## Next action

Executor reads the frame and implements task 1.1 and 1.2 first, running the three locked test files.

## Resume block

```
NEXT SESSION
Role: executor
Read: AGENTS.md, ARCHITECTURE.md, docs/handoffs/20261129-1352-month-preparation.md
Sub-spec: openspec/changes/month-preparation/frame.md (master: specs/SPEC_MASTER.md, row 56)
First action: implement the Frame tasks in order, domain and server first, until the three locked test files pass.
Stop: none
```
