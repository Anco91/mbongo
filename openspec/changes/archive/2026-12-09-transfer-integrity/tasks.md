## 1. Domain
- [x] 1.1 Implement `checkTransferClose` (transfer-archive.ts), `checkTransferReception` (transfer-accounts.ts), `checkTransactionLinkEdit` (transfer-legs.ts)

## 2. Services
- [x] 2.1 `TransferService.close`: `checkTransferClose` → 409
- [x] 2.2 `TransferService.update`: closed target 422; status claimed with `updateMany` in the DB transaction (409 on count 0)
- [x] 2.3 `TransactionService.create` / `update`: `checkTransactionLinkEdit` → 422

## 3. UI and registry
- [x] 3.1 `use-transfers.ts`: invalidate accounts and transactions
- [x] 3.2 `transfers-content.tsx`: « Clore » only when `checkTransferClose` allows it
- [x] 3.3 Registry rows in `ARCHITECTURE.md`
