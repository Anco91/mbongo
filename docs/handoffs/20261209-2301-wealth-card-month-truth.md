# Handoff — wealth-card-month-truth — 2026-12-09 23:01

Sub-spec: `openspec/changes/archive/2026-12-09-wealth-card-month-truth/frame.md` · Handoff: `docs/handoffs/20261209-2301-wealth-card-month-truth.md` · Rules: SES-1..5

## Trigger

SES-1: D4 fast-track delivered (PR 128 merged).

## Done

- D4 fast-track, PR 128 squash-merged as `2afc23d` (`Track: fast`, 3 files):
  - `incomes-step.tsx`: each row shows the month's amount from `computeMonthExpectedIncome` entries (confirmed replaces planned, same transactions source as the recap), suffix « confirmé ».
  - `use-incomes.ts`: `useConfirmIncome` invalidates `incomeQueries.all()` (covers list and detail keys, both nested under `[KEY]`).
  - `editable-item.tsx`: a rejected `onConfirm` shows its message through `FormError` and keeps the draft.

## Left

1. LOW follow-ups from the PR 126 review (one fast-track, 3 files): share `roundCents` (`wealth-view.ts:90` duplicates `projected-balance.ts`); stale `selectedMonth` prop comment in `wealth-card.tsx:34`; account list in the wealth card is hover-only, so `<details>` lines are hard to reach on touch.
2. User data: bank-side November payments are still PENDING in the app (mark them paid on `/schedule`); some charge amounts and one charge currency differ from the statement.
3. Manual check of PR 128: confirm an income with an adjusted amount in the budget wizard; the row shows the confirmed amount.

## Decisions

- The income step reads confirmed amounts from `useMonthTransactions(month)`, like the recap. A confirmation dated outside the month but with `budgetMonth` = month would not show; accepted to keep both screens consistent. Written here.
- No `Run:` trailer: no session ledger exists under `.agents-fw/runs`.

## Files touched

- `apps/web/src/components/budget/steps/incomes-step.tsx` — modified
- `apps/web/src/hooks/use-incomes.ts` — modified
- `apps/web/src/components/patterns/editable-item.tsx` — modified

## Tests

Ledger: tests green at 336cafac480e

`npm run test`: 89 suites, 976 tests pass. `npm run typecheck` pass. `npm run lint`: 0 errors, 3 existing warnings in `__tests__/explain-projected-balance.test.ts`. `arch-check.sh` pass. No locked test touched.

## Blockers / risks

- None. The repo has no CI workflow; merge relied on local checks.

## Next action

Start the LOW follow-ups fast-track (Left 1).

## Resume block

```
NEXT SESSION
Role: advisor
Read: AGENTS.md, ARCHITECTURE.md, docs/handoffs/20261209-2301-wealth-card-month-truth.md
Sub-spec: openspec/changes/archive/2026-12-09-wealth-card-month-truth/frame.md (master: specs/SPEC_MASTER.md)
First action: Start the LOW follow-ups fast-track: share roundCents between wealth-view.ts and projected-balance.ts, fix the stale selectedMonth comment in wealth-card.tsx, make the account lines reachable on touch.
Stop: none
```
