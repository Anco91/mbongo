## 1. Domain

- [x] 1.1 `checkPreparableMonth`, `isPreparationEntryMonth`, `startBalancesToSave` (`packages/shared/src/domain/month-preparation.ts`)
- [x] 1.2 `computeMonthPlan` returns `paymentsTotal` and `provisionsTotal`

## 2. Server

- [x] 2.1 `MonthlyBudgetService.prepare(month, now)`: `checkPreparableMonth` → 422
- [x] 2.2 Controller: no swallowed body (400); `preparedAt` out of `prepareMonthlyBudgetSchema`

## 3. Client

- [x] 3.1 `RecapStep` reads `computeMonthPlan`
- [x] 3.2 `BudgetView.handleFinish`: prepare, save `startBalancesToSave`, error text, push `/?month=<month>`
- [x] 3.3 Dashboard month in the URL (`?month=`, nuqs)
- [x] 3.4 `BudgetPreparationCard`: current + next month (`isPreparationEntryMonth`), « Préparer <mois suivant> » link
- [x] 3.5 Invalidations: remove dead `['dashboard']`, `usePrepareMonthlyBudget` → `monthlyBudgetQueries.all()`, `useSaveMonthStartBalances` → `monthStartBalanceQueries.all()`

## 4. Registry

- [x] 4.1 Registry rows in `ARCHITECTURE.md`
