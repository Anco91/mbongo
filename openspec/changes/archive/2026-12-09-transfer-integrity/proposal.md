## Why

The functional audit (`docs/audits/20261129-functional-audit.md`, change B) found that the transfer screens leave balances stale after a transfer (T1), that an ESTIMATED transfer can be closed with its debit and no credit (T4), that the public transaction API can forge or break transfer legs (T5), and that phase 2 can run twice at once and book two TARGET legs, or credit a closed account (T6).

## What changes

- After creating, completing or closing a transfer, the accounts, transactions and dashboard data are refreshed (no stale balance).
- Only a received (`COMPLETED`) transfer can be closed; closing an `ESTIMATED` one is refused (409).
- The transaction API refuses a hand-made `transferId` / `transferRole` (422) and any account or amount change on a transfer leg (422).
- Phase 2 claims the `ESTIMATED` status inside its DB transaction (a concurrent submit gets 409, one TARGET leg only) and refuses a closed target account (422).

## Out of scope

Transfer delete/edit, negative fees (a favourable rate), the « Clore » confirmation and the silent phase 2 form (change E), account closing guards (change C).
