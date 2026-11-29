---
id: month-preparation
status: ready
branch: claude/change-c-transfer-integrity-36q2n4
tier: medium
locked_at: 8adcf71
locked_tests:
  - apps/web/__tests__/month-preparation.test.ts
  - apps/web/__tests__/month-preparation.service.test.ts
  - apps/web/__tests__/scenarios/month-plan-totals.test.ts
---

# Frame — month-preparation (change D of the 2026-11-29 audit)

OpenSpec change `openspec/changes/month-preparation/`: goal in `proposal.md`, decisions in `design.md`, criteria in `specs/*/spec.md`, checklist in `tasks.md`. Rules: WF-3, WF-9, ROLE-1..4, TEST-1..5, BE-1..4, FE-1..9.

## Summary

The month wizard recap shows the same totals as the dashboard (B1). « Terminer » reports failures, records the start balance of a started month and opens the dashboard on the prepared month (B3). The dashboard offers to prepare the current and the next month (M+1 entry). The prepare route refuses months far from today and invalid bodies (B4). Dead cache invalidations are removed and start balances refresh what depends on them (B6). B2 is decided as intended behaviour and pinned by a guard test. No migration.

## Frame

### Create

None (the stub `packages/shared/src/domain/month-preparation.ts` exists, the Executor replaces its bodies).

### Modify

| Path | Change |
|---|---|
| `packages/shared/src/domain/month-preparation.ts` | implement `checkPreparableMonth`, `isPreparationEntryMonth`, `startBalancesToSave` exactly as documented in the stub doc comments. Remove the `void` lines |
| `packages/shared/src/lib/calculation/month-journey.ts` | `computeMonthPlan` returns `paymentsTotal: budget.paymentsTotal`, `provisionsTotal: budget.provisionsTotal` (replace the two stub zeros) |
| `apps/web/src/server/monthly-budgets/monthly-budget.service.ts` | `prepare(month, now = new Date())`: `checkPreparableMonth(month, format(now, 'yyyy-MM'))` → `HttpError(422, { message })` before the upsert; remove the `void now` stub line |
| `apps/web/src/server/monthly-budgets/monthly-budgets.controller.ts` | `prepare`: `await parseBody(request, prepareMonthlyBudgetSchema)` without `.catch`; the call to the service stays `prepare(month)` |
| `packages/shared/src/schemas/monthly-budget.ts` | `prepareMonthlyBudgetSchema = z.object({})` (drop `preparedAt`); adapt the inferred type and its doc comment |
| `apps/web/src/components/budget/steps/recap-step.tsx` | replace `computeMonthlyBudget` by `computeMonthPlan` (accounts from `useAccounts`, `previousEndBalances: null`, `confirmedIncome` as today); tiles read `paymentsTotal`, `provisionsTotal`, `chargesTotal`, `remaining`; keep `computeMonthExpectedIncome` out (plan returns `incomeTotal`) |
| `apps/web/src/components/budget/budget-view.tsx` | `handleFinish`: `useMonthStart(month)` + `useSaveMonthStartBalances`; `prepare`, then save `startBalancesToSave({ month, currentMonth: currentMonthKey(), accounts, suggested, saved })` when non-empty, then `router.push(`/?month=${month}`)`; `try/catch` shows the error message in a `FormError` under the buttons |
| `apps/web/src/components/dashboard/dashboard-content.tsx` | `selectedMonth` from `useQueryState('month', parseAsString.withDefault(currentMonthKey()))`; invalid key (`isValidMonthKey`) → current month; the month cursor writes the URL |
| `apps/web/src/components/dashboard/cards/budget-preparation-card.tsx` | show for `isPreparationEntryMonth(selectedMonth, currentMonthKey())` instead of `selectedMonth !== current`; the current-month card (prepared or not) adds a link « Préparer <mois suivant> » (`monthLongLabel(shiftMonthKey(current, 1))`) to `/budget/<next>` |
| `apps/web/src/hooks/use-monthly-budget.ts` | remove `['dashboard']`; `usePrepareMonthlyBudget` also invalidates `monthlyBudgetQueries.all()` |
| `apps/web/src/hooks/use-incomes.ts` | remove the two `['dashboard']` invalidations (lines ~185, ~207) |
| `apps/web/src/hooks/use-month-start-balances.ts` | `useSaveMonthStartBalances` invalidates `monthStartBalanceQueries.all()` |
| `ARCHITECTURE.md` | registry rows for `month-preparation.ts` and the plan split (CTX-3) |

Advisor only (never the Executor): `specs/current/monthly-budget/spec.md` (SPEC-2, updated at review).

### Read (allow-list)

- `ARCHITECTURE.md`, this change folder, the files above, `apps/web/src/components/budget/use-month-start.ts`, `apps/web/src/lib/month-navigation.ts`, `apps/web/src/queries/monthly-budgets.ts`, `apps/web/src/queries/month-start-balances.ts`, `apps/web/src/server/common/http.ts`, `packages/shared/src/schemas/month-start-balance.ts`.

### Reuse

- `computeMonthPlan`, `suggestMonthStart`, `useMonthStart`, `saveMonthStartBalancesSchema`, `HttpError`, `shiftMonthKey`, `monthLongLabel`, `currentMonthKey`, `isValidMonthKey`, `FormError`, nuqs `useQueryState`.

### Libraries

- None new. `date-fns` `format`, nuqs, TanStack Query already present.

### Forbidden

- Schema/migration, other files, locked tests, UI tests. No logic in controllers or routes beyond validate/delegate. Do not change `computeMonthlyBudget` or `expectedMonthPayments` (B2 stays as is). Do not record start balances for a future month. No reopen/un-prepare feature.
- Checks before commit: `.agents-fw/scripts/test-lock.sh openspec/changes/month-preparation/frame.md`, `npm run test`, `npm run typecheck`, `npm run lint`.

## Tests

### Locked

- `apps/web/__tests__/month-preparation.test.ts` — pure rules: window, M+1 entry, start balances to save.
- `apps/web/__tests__/month-preparation.service.test.ts` — service 422 outside the window; controller 400 on invalid body.
- `apps/web/__tests__/scenarios/month-plan-totals.test.ts` — plan payments/provisions split (B1) and the B2 guard (green today, kept as a guard).

Proof of failure: `cd apps/web && npx jest __tests__/month-preparation __tests__/scenarios/month-plan-totals` → 21 failing, 8 passing (stubs throw `not implemented`; the plan returns zero splits; the service and controller keep the old behaviour; the passing ones are guards: B2, in-window prepare, `{}` body, bad month key).

### Proposed by the Executor

| Path | What it covers | Status |
|---|---|---|

### Test change requests

| Test | Reason | Proposal | Decision |
|---|---|---|---|

## Handoffs

