---
id: account-integrity
status: done
branch: claude/change-c-transfer-integrity-77paqo
tier: medium
locked_at: 6773e75
locked_tests:
  - apps/web/__tests__/account-integrity.test.ts
  - apps/web/__tests__/account-integrity.service.test.ts
---

# Frame — account-integrity (change C of the 2026-11-29 audit)

OpenSpec change `openspec/changes/account-integrity/`: goal in `proposal.md`, decisions in `design.md`, criteria in `specs/*/spec.md`, checklist in `tasks.md`. Rules: WF-3, WF-9, ROLE-1..4, TEST-1..5, BE-1..4.

## Summary

An account closes only when nothing live depends on it, and a closed account takes no new charge, transaction, income or auto debit. Editing an account cannot change currency or type under history, cannot make it settle on itself and never writes its status. Deleting an account is refused when any record points at it. Fixes audit items A1, A2, A3. No migration.

## Frame

### Create

None (the stub file exists, the Executor replaces its bodies).

### Modify

| Path | Change |
|---|---|
| `packages/shared/src/domain/account-integrity.ts` | implement `checkAccountClose`, `checkAccountRemoval`, `checkAccountEdit`, `checkAccountUsable` exactly as documented in the stub doc comments (messages: close `Account cannot be closed: it still has <kinds joined by ", ">`; removal `Account has existing data (<kinds joined by ", ">) — close it instead`; the three edit messages and `Account is closed` are in the doc comments and the tests). Remove the `void` lines |
| `apps/web/src/server/accounts/account.service.ts` | `close`: after the 404, if `existing.status === 'CLOSED'` return it untouched; else count in `Promise.all`: `prisma.payment.count({ where: { status: 'PENDING', charge: { accountId: id } } })`, `prisma.charge.count({ where: { accountId: id, OR: [{ endDate: null }, { endDate: { gte: new Date() } }] } })`, `prisma.transfer.count({ where: { status: 'ESTIMATED', OR: [{ sourceAccountId: id }, { targetAccountId: id }] } })`, `prisma.income.count({ where: { accountId: id, active: true, OR: [{ endDate: null }, { endDate: { gte: new Date() } }] } })`, `prisma.account.count({ where: { linkedAccountId: id, status: 'ACTIVE' } })` → `checkAccountClose` → `HttpError(409, { message })`. `update`: `findUnique` with `include: { _count: { select: { transactions, snapshots, charges, incomes, monthStartBalances, outgoingTransfers, incomingTransfers, settlementCards } } }`; build `AccountData` (`transfers` = outgoing + incoming, `cards` = settlementCards; missing counts read as 0) and call `checkAccountEdit({ id, currency, accountType, status }, input, data)` → `HttpError(422, { message })` before `validateLinkedAccount`; `toPrisma` no longer writes `status` nor `closedAt`. `remove`: same `_count` include → `checkAccountRemoval` → `HttpError(409, { message })`; drop the old `include` of `take: 1` lists |
| `apps/web/src/server/charges/charge.service.ts` | `create`: after the unknown-account 422, `checkAccountUsable(account)` → `HttpError(422, { message })`. `update`: when `input.accountId` is defined and differs from `existing.accountId`, load that account (422 if unknown) and apply `checkAccountUsable`; before any write |
| `apps/web/src/server/transactions/transaction.service.ts` | `create`: after `checkTransactionLinkEdit`, `prisma.account.findUnique({ where: { id: input.accountId } })`; only when it exists, `checkAccountUsable` → `HttpError(422, { message })`. An unknown account keeps its current behaviour. `update` unchanged |
| `apps/web/src/server/incomes/income.service.ts` | `create`: after the unknown-account 422, `checkAccountUsable` → 422. `update`: when `input.accountId` is defined and differs from the stored one, load the account (422 if unknown) and apply `checkAccountUsable`, before the write |
| `apps/web/src/server/payments/payment.service.ts` | `chargeAccount` also returns `status`; `tick` refuses a closed account with `checkAccountUsable` → `HttpError(422, { message })` before `planDebit` and the DB transaction. The edit-in-place path (`planDebit` for an already linked payment) is unchanged |
| `ARCHITECTURE.md` | registry row for `account-integrity.ts` (CTX-3) |
| `apps/web/__tests__/account.service.test.ts` | done by the Advisor: close success, both remove cases and the `closedAt` cases removed (covered by the locked file); update mocks carry `_count` |

Advisor only (never the Executor): `specs/current/account-management/spec.md` (SPEC-2, updated at review).

### Read (allow-list)

- `ARCHITECTURE.md`, this change folder, the files above, `apps/web/src/server/common/http.ts`, `apps/web/prisma/schema.prisma` (counts relation names).

### Reuse

- `HttpError`, `checkChargeRemoval` (message style), the existing `validateLinkedAccount`.

### Libraries

- None new. No new dependency.

### Forbidden

- Schema, migration, other files, locked tests. No UI change (`DeleteButton` already shows the server message). No logic in controllers or routes. No change to `TransferService` (phase 2 already refuses a closed target, change B). No reopen route.
- Checks before commit: `.agents-fw/scripts/test-lock.sh openspec/changes/account-integrity/frame.md`, `npm run test`, `npm run typecheck`, `npm run lint`.

## Tests

### Locked

- `apps/web/__tests__/account-integrity.test.ts` — pure rules (close, usable, edit, removal).
- `apps/web/__tests__/account-integrity.service.test.ts` — service wiring: close 409 per blocker and idempotent close, update 422 (history, self-settlement, status) and no `status`/`closedAt` write, remove 409 per record kind, closed account 422 on charge / transaction / income / payment tick.

Proof of failure: `cd apps/web && npx jest __tests__/account-integrity` → 57 failing, 1 passing (stubs throw `not implemented`; services still use the old behaviour).

### Proposed by the Executor

| Path | What it covers | Status |
|---|---|---|

### Test change requests

| Test | Reason | Proposal | Decision |
|---|---|---|---|

## Handoffs

- `docs/handoffs/20261129-1325-account-integrity.md` — change merged (PR #121).
