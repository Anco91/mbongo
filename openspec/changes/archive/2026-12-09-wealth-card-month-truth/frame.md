---
id: wealth-card-month-truth
status: ready
phase: done
branch: feat/wealth-card-month-truth
tier: medium
locked_at: fa3ce67
locked_tests:
  - apps/web/__tests__/scenarios/wealth-card-month-truth.test.ts
  - apps/web/__tests__/explain-projected-balance.test.ts
  - apps/web/__tests__/stubs/december-household-fixture.ts
holdout_sha:
---

# Frame — wealth-card-month-truth

OpenSpec change `openspec/changes/wealth-card-month-truth/`: goal in `proposal.md`, decisions in `design.md`, criteria in `specs/dashboard/spec.md`, checklist in `tasks.md`. Rules: WF-3, WF-9, ROLE-1..4, TEST-1..5, FE-1..9.

## Summary

The December wealth card could not be read: its lines used today's balances while the headline used the saved starts, overdue payments were counted silently, and no account line was explained. The card now shows the household « Reste à vivre fin <mois> » and « dont épargne » from the same projection, flags unpaid payments of earlier months on anchored accounts with a link to `/schedule`, and unfolds each account line (start, incomes, transfers, charges, cards, other). A payment in another currency than its account is converted. No migration.

## Obligations

1. `explainProjectedBalance` returns `end === computeProjectedBalance(input).balances[id]` on the saved, today and past paths; null for a non-ACTIVE or unknown account.
2. Flows are classified as `design.md` says (first match wins), each category cent-rounded, every key present.
3. The output of `computeProjectedBalance` is unchanged for every existing test; only D5 changes a balance (payment currency ≠ account currency, rate known).
4. `computeWealthView` returns `summary` (`remainingToLiveEur`, `savingsEur`, `overdue`) and `explanations` for past/current months; `summary: null`, `explanations: {}` for a future month.
5. The wealth card shows « Reste à vivre fin <mois> » (« avant dépenses courantes »), « dont épargne », the overdue banner (only when `overdue.count > 0`, link `/schedule`), and unfoldable account lines; « dont charges dues », « Patrimoine net » and « Reste à vivre (comptes) » are gone.

## Frame

### Create

None (stubs exist: `explainProjectedBalance` throws, `computeWealthView` returns `summary: null, explanations: {}`; the Executor replaces them).

### Modify

| Path | Change |
|---|---|
| `packages/shared/src/lib/calculation/projected-balance.ts` | Implement `explainProjectedBalance` as its doc comment says. Refactor `futureFlows` / `settlementFlows` so each delta carries a `FlowCategory` (e.g. `Map<string, Record<FlowCategory, number>>`); `windowFlows` keeps feeding `computeProjectedBalance` with the summed deltas, so its output is unchanged. Build the set of `payment.transactionId` (non-null) to classify a transaction as `charge`. D5 in step 3: payment currency ≠ account currency and `rate` non-null → CHF→EUR `counterValue(amount, rate)`, EUR→CHF `amount / rate`; else raw. Start: `saved` = override, `today` = `balanceAsOf(account, transactions, today)`, `monthEnd` = `balanceAsOf` at month end with all flows 0. `end` = `roundCents(start + Σ raw deltas)`, same as the projection |
| `packages/shared/src/lib/calculation/wealth-view.ts` | Fill `summary` and `explanations` (past/current only). `remainingToLiveEur` = `computeRemainingToLive(input.accounts, projection.balances, 0, input.rate)`; `savingsEur` = same over ACTIVE `SAVINGS` accounts (CHF via `counterValue`, null without rate, cent-rounded). `overdue`: PENDING payments, charge not `provisioned`, `dueDate` < `${monthKey}-01`, charge account in `startOverrides` and state ≠ `past`; `totalEur` cent-rounded (CHF at rate, null if a CHF payment has no rate); `paymentIds` sorted by `dueDate` then id. `explanations` = `explainProjectedBalance` for each ACTIVE account |
| `apps/web/src/components/dashboard/use-dashboard-data.ts` | Remove `dueChargesEur`, `netOfDueEur`, `remainingToLiveEur` (fields, memos, imports) and the `pendingUntil(currentMonthKey())` query (`currentPayments`) |
| `apps/web/src/components/dashboard/cards/wealth-card.tsx` | Remove the three props and the « today » `<dl>`. Under the headline, when `view.summary`: « Reste à vivre fin <monthNameLabel> » (large, `formatAmount(convert(...))`, « avant dépenses courantes », « indisponible » when null) and « dont épargne ». When `summary.overdue.count > 0`: an amber banner « {count} échéance(s) d'avant {monthNameLabel} non réglée(s) ({total}) — non déduites » with a `next/link` to `/schedule`. `NetWorthTermRow` becomes a `<details>`: summary = current line; body = « Départ » (label by `startKind`: « enregistré » / « aujourd'hui » / « fin de mois »), then each non-zero flow (« Revenus », « Virements reçus », « Virements envoyés », « Charges », « Carte », « Autres »), then « = solde », amounts in the account currency |
| `apps/web/src/components/dashboard/dashboard-content.tsx` | Stop reading and passing `dueChargesEur`, `netOfDueEur`, `remainingToLiveEur` |
| `ARCHITECTURE.md` | Registry: row for `explainProjectedBalance` / `BalanceExplanation`; update the `computeWealthView` row (summary, explanations); update the `due-charges` and `remaining-to-live` rows (no longer shown in `WealthCard`; `computeRemainingToLive` reused by `WealthView.summary`) (CTX-3) |

Advisor only (never the Executor): `specs/current/dashboard/spec.md` (SPEC-2, updated at review).

### Read (allow-list)

- `ARCHITECTURE.md`, this change folder, the files above, the locked tests and fixture, `packages/shared/src/lib/calculation/remaining-to-live.ts`, `packages/shared/src/domain/conversion.ts`, `packages/shared/src/domain/balance.ts`, `packages/shared/src/lib/calculation/consolidated.ts` (`NetWorthTerm`), `apps/web/src/lib/format.ts`, `apps/web/src/lib/month-navigation.ts`.

### Reuse

- `computeRemainingToLive`, `counterValue`, `balanceAsOf`, `listNetWorthTerms`, `monthNameLabel`, `formatAmount`, `useDisplayCurrency`, `Card`, `next/link`.

### Style exemplars

- `packages/shared/src/domain/schedule.ts` — pure functions; `apps/web/src/components/patterns/editable-item.tsx` — UI.

### Libraries

- None new.

### Forbidden

- Any file not listed above, the locked tests and fixture, UI tests. No schema, migration or route. No « mark as paid » UI or bulk action (the banner only links to `/schedule`). Do not delete `computeDueCharges`, `computeNetOfDue`, `computeRemainingToLive` or `DashboardGuard`'s prefetch. Do not change the income step (D4 is a separate fast-track). No `useEffect`.
- Checks before commit: `.agents-fw/scripts/test-lock.sh openspec/changes/wealth-card-month-truth/frame.md`, `npm run test`, `npm run typecheck`, `npm run lint`.

## Tests

### Locked

- `apps/web/__tests__/scenarios/wealth-card-month-truth.test.ts` — the December household: −558.52 explained, remaining 979.59, savings 3658, overdue on anchored accounts only, D5 conversions.
- `apps/web/__tests__/explain-projected-balance.test.ts` — invariant on the saved/today/past paths, start kinds, classification, null cases.
- `apps/web/__tests__/stubs/december-household-fixture.ts` — fictional fixture.

Proof of failure: `cd apps/web && npx jest __tests__/scenarios/wealth-card-month-truth __tests__/explain-projected-balance` → 29 failing, 4 passing (17 `not implemented`, the others `summary: null` or D5 not converted; the passing ones are guards: −558.52 and November ignored on the anchored path, future month summary null, raw D5 amount without rate).

### Proposed by the Executor

| Path | What it covers | Status |
|---|---|---|

### Test change requests

| Test | Reason | Proposal | Decision |
|---|---|---|---|

## Handoffs
- `docs/handoffs/20261209-2254-wealth-card-month-truth.md` — implemented (336cafa), spec updated (f9a37b4), review pending
- `docs/handoffs/20261209-2258-wealth-card-month-truth.md` — review approved, done, merged (PR 126, 48a7b2f), archived
- `docs/handoffs/20261209-2301-wealth-card-month-truth.md` — D4 fast-track merged (PR 128, 2afc23d)
- `docs/handoffs/20261209-2305-wealth-card-month-truth.md` — LOW follow-ups fast-track merged (PR 130, 52d85b3)
