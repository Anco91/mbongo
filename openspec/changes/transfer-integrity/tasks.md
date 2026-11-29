## 1. Domain
- [ ] 1.1 Implement `checkTransferClose` (transfer-archive.ts), `checkTransferReception` (transfer-accounts.ts), `checkTransactionLinkEdit` (transfer-legs.ts)

## 2. Services
- [ ] 2.1 `TransferService.close`: `checkTransferClose` → 409
- [ ] 2.2 `TransferService.update`: closed target 422; status claimed with `updateMany` in the DB transaction (409 on count 0)
- [ ] 2.3 `TransactionService.create` / `update`: `checkTransactionLinkEdit` → 422

## 3. UI and registry
- [ ] 3.1 `use-transfers.ts`: invalidate accounts and transactions
- [ ] 3.2 `transfers-content.tsx`: « Clore » only when `checkTransferClose` allows it
- [ ] 3.3 Registry rows in `ARCHITECTURE.md`
