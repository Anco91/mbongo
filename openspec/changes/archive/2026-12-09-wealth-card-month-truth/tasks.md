## 1. Domain

- [ ] 1.1 `explainProjectedBalance` in `projected-balance.ts` (category-tagged window flows, output of `computeProjectedBalance` unchanged)
- [ ] 1.2 D5: PENDING payment converted to its account currency before it is subtracted
- [ ] 1.3 `computeWealthView` returns `summary` (remaining, savings, overdue) and `explanations`

## 2. Client

- [ ] 2.1 `useDashboardData`: drop `dueChargesEur`, `netOfDueEur`, `remainingToLiveEur` and the current-month pending query
- [ ] 2.2 `WealthCard`: « Reste à vivre fin <mois> », « dont épargne », overdue banner linking to `/schedule`, unfoldable account lines
- [ ] 2.3 `DashboardContent`: stop passing the removed props

## 3. Registry

- [ ] 3.1 `ARCHITECTURE.md` rows for `explainProjectedBalance` and `WealthView.summary`
