## Context

User report 2026-12-09 on the December 2026 budget. Every December account is anchored on a saved start balance (spec 43). Verified on the local data: the overdrawn current account ends at −558.52 = start −2578 + transfer received 4972.38 − transfer sent 1404 − December PENDING payments 1548.90. The arithmetic is right; the card lacks a household total and an explanation.

## Decisions (PM kickoff, AUTO-1)

- One change, tier medium. D4 (incomes step) is split out as a fast-track (`incomes-step.tsx`, `use-incomes.ts`, `editable-item.tsx`, UI only, no locked test per TEST-2) to keep this Frame within ~8 production files.
- `explainProjectedBalance(input, accountId)` lives in `projected-balance.ts` and reuses the same window flows as `computeProjectedBalance`, tagged by category. Its `end` equals `computeProjectedBalance(input).balances[accountId]`; `start + Σ flows` equals `end` up to cent rounding. `startKind`: `saved` (anchored), `today` (current/future month without override), `monthEnd` (past month, all flows 0). Non-ACTIVE or unknown account → null.
- Classification, first match wins. Transaction: `incomeId` → `income`; `transferRole` SOURCE → `transferOut`, TARGET → `transferIn`; id equal to a payment's `transactionId` → `charge`; else `other`. Unconfirmed due income → `income`. PENDING payment → `charge`. Missing TARGET leg of an ESTIMATED transfer → `transferIn`. Next card settlement → `card` on both the card and its settlement account.
- D5: a PENDING payment whose currency differs from its account's: CHF → EUR with `counterValue(amount, rate)`, EUR → CHF with `amount / rate`; no rate → raw amount (current behaviour). Existing fixtures have no such payment, so no locked test changes.
- `WealthView` gains `summary` and `explanations`. `summary` is null for a future month. `remainingToLiveEur` = `computeRemainingToLive(accounts, projection.balances, 0, rate)`; `savingsEur` = the same sum over ACTIVE SAVINGS accounts; both null when a CHF account needs a missing rate.
- Overdue = PENDING payment, charge not provisioned, `dueDate` before the first day of the month, on an account anchored in this projection (current/future month with a start override). Only those are « non déduites »: on a non-anchored account the projection already subtracts overdue payments. Past month → empty. `totalEur` converts CHF at the rate (null when a CHF payment has no rate). `paymentIds` sorted by `dueDate` then id.
- No bulk « mark as paid » (supersedes plan §5): the banner links to `/schedule`. Marking PAID without `paidAt` debits on `dueDate` (`payment-debit.ts`), so a saved start stays unchanged.
- `computeDueCharges`, `computeNetOfDue` and `computeRemainingToLive` stay (own tests, reuse); only the hook fields `dueChargesEur`, `netOfDueEur`, `remainingToLiveEur` and the card props go. The `pendingUntil(currentMonthKey())` query in the hook goes; `DashboardGuard` keeps its prefetch (same key as the default selected month).
- The fixture is a fictional household with the user's amounts; no names, merchants or statement lines from the real data.
- No migration, no schema, no new route.

## Reuse

`computeProjectedBalance` window flows, `computeRemainingToLive`, `counterValue`, `listNetWorthTerms`, `monthNameLabel`, `formatAmount`, `Card`.
