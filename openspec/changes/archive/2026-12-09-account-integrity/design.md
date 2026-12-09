## Decisions (PM kickoff, AUTO-1)

- A1 close guard: five counts (`pendingPayments`, `activeCharges`, `estimatedTransfers`, `activeIncomes`, `activeCards`) fed to one pure function `checkAccountClose`; service answers 409. « Active » = no end date or end date today or later (charges, income sources with `active: true`); cards = ACTIVE accounts whose `linkedAccountId` is this account. A charge that ran its course without an end date must get one first (same rule as charge removal, change A).
- A1 closed account usable: `checkAccountUsable` replayed on charge create / account change, transaction create, income create / account change and the payment auto debit (`tick`) → 422. Editing an existing transaction or payment stays allowed (history fixes). `TransactionService.create` only refuses when the account exists and is closed: an unknown account keeps its current behaviour (locked change B tests mock no account there).
- A1 idempotent close: closing a closed account returns it untouched (`closedAt` kept).
- A2: `checkAccountEdit` on the stored row plus `_count` of related records. Status and `closedAt` are never written by `update` (dropped from `toPrisma`), a changed status is refused 422: the close endpoint is the only door. Reopening is not offered (no UI, no route); reversible by adding a reopen route later.
- A3: DELETE is exposed (`app/api/accounts/[id]/route.ts`, repository `remove`, no hook, no UI), so the guard is completed rather than removing the code: `checkAccountRemoval` over `_count`, including month start balances (derived data a cascade would silently erase).
- `update` and `remove` read `include: { _count: { select: {...} } }` in the same `findUnique`; `close` runs five `count` queries in `Promise.all`.
- No migration, no schema change.

## Reuse

`HttpError`, `checkChargeRemoval` neighbour pattern (message lists the cause), `DeleteButton` already shows the server message of a refused close.
