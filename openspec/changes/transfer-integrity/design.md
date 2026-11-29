## Decisions (PM kickoff, AUTO-1)

- T4: closing an ESTIMATED transfer is refused (409), not reopened. Reopen needs a new route and UI; refusal keeps the invariant "a CLOSED transfer is received" with one pure rule. Consequence: an abandoned send cannot be archived until delete/edit of transfers exists (out of scope, audit lists it). Reversible: relax `checkTransferClose`.
- T5: the guard lives in the service (422), driven by one pure function replayed on create and update. `createTransactionSchema` keeps its fields (client types unchanged). Equal-to-stored values are allowed because forms send the whole row.
- T6: status claimed with `tx.transfer.updateMany({ where: { id, status: 'ESTIMATED' } })` inside the DB transaction, count 0 → 409, then `findUniqueOrThrow`. The early `findUnique` stays for 404, messages and the estimated amount. Closed target refused 422 (`checkTransferReception`, source untouched: money already left).
- T6 negative fees: kept (a favourable rate gives negative fees, `checkTransferLegs` accepts it). « Clore » confirmation and silent phase 2 form: change E.
- T1: `use-transfers.ts` invalidates `transferQueries.all()`, `accountQueries.all()` and `transactionQueries.all()` in the three mutations (dashboard data derives from those keys; the `['dashboard']` key is dead, audit B6, change D). Hook glue, no test (TEST-2).
- No migration, no schema change.

## Reuse

`HttpError`, `checkTransferAccounts` neighbour file, `isTransferClosed`, `accountQueries`, `transactionQueries`.
