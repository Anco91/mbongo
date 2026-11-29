## 1. Domain
- [x] 1.1 Implement `checkAccountClose`, `checkAccountRemoval`, `checkAccountEdit`, `checkAccountUsable` (`packages/shared/src/domain/account-integrity.ts`)

## 2. Account service
- [x] 2.1 `close`: idempotent on a closed account; five counts → `checkAccountClose` → 409
- [x] 2.2 `update`: `_count` + `checkAccountEdit` → 422; `status`/`closedAt` never written
- [x] 2.3 `remove`: `_count` + `checkAccountRemoval` → 409

## 3. Closed account takes nothing new
- [x] 3.1 `ChargeService.create` / `update` (account change) → 422
- [x] 3.2 `TransactionService.create` → 422
- [x] 3.3 `IncomeService.create` / `update` (account change) → 422
- [x] 3.4 `PaymentService.tick`: refuse before the auto debit → 422

## 4. Registry
- [x] 4.1 Registry rows in `ARCHITECTURE.md`
