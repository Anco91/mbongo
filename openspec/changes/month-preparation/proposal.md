## Why

The functional audit (`docs/audits/20261129-functional-audit.md`, change D) found that the month preparation wizard disagrees with the dashboard and breaks at its last step. The recap sums only the persisted payments (B1) while the dashboard counts the scheduled ones too, so the two totals differ. « Terminer » has no error handling, always goes back to the current month and records no start balance (B3). The only way to prepare the next month is to type its URL. `PUT /api/monthly-budgets/{month}` accepts any month and swallows an invalid body (B4). Several invalidations target a `['dashboard']` key no query uses, and saving start balances does not refresh what depends on them (B6).

## What changes

- The recap reads the month plan (`computeMonthPlan`), the same source as the dashboard: payments, provisions, charges, remaining.
- « Terminer » shows an error when the preparation fails, records the start balance of the active accounts (month started only) and opens the dashboard on the prepared month (`/?month=YYYY-MM`).
- The dashboard card invites to prepare the current month and the next month; the current card also links to the next month.
- The dashboard month is read from the URL (`?month=`), so the redirect lands on the prepared month.
- Preparing a month outside 12 months before or after today is refused (422); an invalid body is refused (400); the unused `preparedAt` field leaves the request schema.
- Dead `['dashboard']` invalidations are removed; saving start balances refreshes every month start query.

## Out of scope

B2 (decided: reconstruction of past months is intended, a guard test pins it), B5 (time zones), B7 (spec drift, French `[mois]` route segment, `BudgetGuard`), « un-prepare » a month, keeping the wizard step in the URL, form error states (change E).
