## 1. Domain
- [ ] 1.1 `checkPreparableMonth`, `isPreparationEntryMonth`, `startBalancesToSave` (`packages/shared/src/domain/month-preparation.ts`)
- [ ] 1.2 `computeMonthPlan` returns `paymentsTotal` and `provisionsTotal`

## 2. Server
- [ ] 2.1 `MonthlyBudgetService.prepare(month, now)`: `checkPreparableMonth` → 422
- [ ] 2.2 Controller: no swallowed body (400); `preparedAt` out of `prepareMonthlyBudgetSchema`

## 3. Client
- [ ] 3.1 `RecapStep` reads `computeMonthPlan`
- [ ] 3.2 `BudgetView.handleFinish`: prepare, save `startBalancesToSave`, error text, push `/?month=<month>`
- [ ] 3.3 Dashboard month in the URL (`?month=`, nuqs)
- [ ] 3.4 `BudgetPreparationCard`: current + next month (`isPreparationEntryMonth`), « Préparer <mois suivant> » link
- [ ] 3.5 Invalidations: remove dead `['dashboard']`, `usePrepareMonthlyBudget` → `monthlyBudgetQueries.all()`, `useSaveMonthStartBalances` → `monthStartBalanceQueries.all()`

## 4. Registry
- [ ] 4.1 Registry rows in `ARCHITECTURE.md`
