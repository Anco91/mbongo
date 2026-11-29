---
id: transfer-integrity
status: ready
branch: claude/change-a-delivery-pr119-umj7p7
tier: medium
locked_at: f799a3e
locked_tests:
  - apps/web/__tests__/transfer-integrity.test.ts
  - apps/web/__tests__/transfer-integrity.service.test.ts
---

# Frame — transfer-integrity (change B of the 2026-11-29 audit)

OpenSpec change `openspec/changes/transfer-integrity/`: goal in `proposal.md`, criteria in
`specs/*/spec.md`, checklist in `tasks.md`. Rules: WF-3, WF-9, ROLE-1..4, TEST-1..5, BE-1..4.

## Summary

Balances refresh after a transfer; only a received transfer can be closed; the transaction API can no longer forge or break transfer legs; phase 2 cannot book two credits or credit a closed account. Fixes audit items T1, T4, T5, T6. No migration.

## Frame

### Create

None (stubs exist, the Executor replaces their bodies).

### Modify

| Path | Change |
|---|---|
| `packages/shared/src/domain/transfer-archive.ts` | implement `checkTransferClose(transfer)`: `ESTIMATED` → message mentioning « complete » (e.g. « Complete the transfer before closing it »); `COMPLETED` and `CLOSED` → null |
| `packages/shared/src/domain/transfer-accounts.ts` | implement `checkTransferReception(target)`: `CLOSED` → `'Target account is closed'`, else null |
| `packages/shared/src/domain/transfer-legs.ts` | implement `checkTransactionLinkEdit(existing, input)`. Create (`existing` null): `transferId` / `transferRole` not null/undefined → refusal « A transaction cannot be linked to a transfer by hand ». Edit: `transferId` / `transferRole` defined and different from stored → same refusal; stored `transferId` not null (a leg): `accountId` different, or `amount` differing by more than 0.005 → « A transfer leg keeps its account and amount ». Equal values are not changes |
| `apps/web/src/server/transfers/transfer.service.ts` | `close`: after the CLOSED early return, `checkTransferClose(existing)` → `HttpError(409, message)`. `update`: after the status checks, `prisma.account.findUnique({ where: { id: targetAccountId } })` → 404 if missing, `checkTransferReception` → `HttpError(422, message)`. In the `$transaction`, replace `tx.transfer.update` by `tx.transfer.updateMany({ where: { id, status: 'ESTIMATED' }, data: { status: 'COMPLETED', amountReceived, receivedAt, rateEffective, fees } })`; `count === 0` → `HttpError(409, 'Transfer is already completed')` before any `tx.transaction.create`; then `tx.transfer.findUniqueOrThrow({ where: { id } })` is the returned row |
| `apps/web/src/server/transactions/transaction.service.ts` | `create`: `checkTransactionLinkEdit(null, input)` → `HttpError(422, message)` before the write. `update`: after the not-found check, `checkTransactionLinkEdit(existing, input)` → 422. Keep the other guards and `remove` unchanged |
| `apps/web/src/hooks/use-transfers.ts` | the three `onSuccess` also invalidate `accountQueries.all()` and `transactionQueries.all()` (import them from `@/queries/accounts`, `@/queries/transactions`) |
| `apps/web/src/components/transfers/transfers-content.tsx` | show `CloseTransferButton` only when `checkTransferClose(transfer) === null && !isTransferClosed(transfer)` |
| `ARCHITECTURE.md` | registry rows for the three functions (CTX-3) |
| `apps/web/__tests__/transfer.service.test.ts` | done by the Advisor: close case `ESTIMATED` removed (now refused) |

Advisor only (never the Executor): `specs/current/transfer-management/spec.md` (SPEC-2, updated at review).

### Read (allow-list)

- `ARCHITECTURE.md`, this change folder, the files above, `apps/web/src/server/common/http.ts`.

### Reuse

- `HttpError`, `isTransferClosed`, `accountQueries`, `transactionQueries`, `TransferAccountRef`.

### Libraries

- None new. No new dependency.

### Forbidden

- Schema, migration, other files, locked tests. No `useEffect`, no logic in controllers, no change to `TransferService.create` / `createExternal`, no change to `createTransactionSchema`.
- Checks before commit: `.agents-fw/scripts/test-lock.sh openspec/changes/transfer-integrity/frame.md`, `npm run test`, `npm run typecheck`, `npm run lint`.

## Tests

### Locked

- `apps/web/__tests__/transfer-integrity.test.ts` — pure rules (close, reception, link edit).
- `apps/web/__tests__/transfer-integrity.service.test.ts` — service wiring: close ESTIMATED 409, phase 2 claims status in the transaction (409 on lost race, 422 closed target), transaction API 422 on forged link or leg change.

Proof of failure: `cd apps/web && npx jest __tests__/transfer-integrity` → 22 failing (stubs throw `not implemented`; services still use the old behaviour).

### Proposed by the Executor

| Path | What it covers | Status |
|---|---|---|

### Test change requests

| Test | Reason | Proposal | Decision |
|---|---|---|---|

## Handoffs
