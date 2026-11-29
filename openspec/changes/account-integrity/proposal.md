## Why

The functional audit (`docs/audits/20261129-functional-audit.md`, change C) found that closing an account checks nothing (A1): pending payments, active charges, estimated transfers, income sources and settlement cards keep pointing at a dead account, and charges, transactions, incomes and payment debits can still be booked on it. `update` can change currency or type under an account with history, make a card settle on itself, and flip status without `closedAt` (A2). The hard delete misses incoming transfers, income sources, settlement cards and month start balances, which a cascade then erases (A3).

## What changes

- Closing an account is refused (409) while it still has pending payments, active charges, estimated transfers, active income sources or active settlement cards; the message names them. Closing a closed account changes nothing.
- A closed account takes no new charge, transaction, income source or payment auto debit (422), and no existing charge or income source can be moved to it.
- Editing an account can no longer change currency or type once it has transactions, snapshots, transfers, charges or income sources; cannot make it settle on itself; and never writes `status` or `closedAt` (only the close endpoint does).
- Deleting an account is refused (409) when any record points at it (transactions, snapshots, transfers in or out, charges, income sources, settlement cards, month start balances).

## Out of scope

Reopening a closed account (no UI, no route), error states of the edit forms (change E), new UI (the close button already shows the server message).
