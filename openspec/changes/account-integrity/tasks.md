## 1. Domain
- [ ] 1.1 Implement `checkAccountClose`, `checkAccountRemoval`, `checkAccountEdit`, `checkAccountUsable` (`packages/shared/src/domain/account-integrity.ts`)

## 2. Account service
- [ ] 2.1 `close`: idempotent on a closed account; five counts → `checkAccountClose` → 409
- [ ] 2.2 `update`: `_count` + `checkAccountEdit` → 422; `status`/`closedAt` never written
- [ ] 2.3 `remove`: `_count` + `checkAccountRemoval` → 409

## 3. Closed account takes nothing new
- [ ] 3.1 `ChargeService.create` / `update` (account change) → 422
- [ ] 3.2 `TransactionService.create` → 422
- [ ] 3.3 `IncomeService.create` / `update` (account change) → 422
- [ ] 3.4 `PaymentService.tick`: refuse before the auto debit → 422

## 4. Registry
- [ ] 4.1 Registry rows in `ARCHITECTURE.md`
