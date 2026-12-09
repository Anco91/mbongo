## Why

The functional audit (`docs/audits/20261129-functional-audit.md`) found that editing a charge duplicates paid payments (C2), deleting a charge erases its paid history and orphans their transactions (C4), a reconciled payment can be set back to PENDING while keeping its link (P3), and a charge edit can leave a schedule invalid and answer 500 (C5).

## What changes

- Editing a charge schedule never recreates a period that already holds a PAID or reconciled payment.
- Deleting a charge with PAID or linked payments is refused (409, « set an end date instead »); otherwise it is deleted with its auto debits in one transaction. The confirmation text stops promising kept history.
- A payment reconciled to a real transaction cannot change status without being unlinked first (422).
- An edit is checked against the merged charge: TEMPORARY keeps its end date, INSTALLMENT its count, end date not before start date (422 instead of 500).

## Out of scope

C6 (closed or foreign-currency account on a charge), P4, account guards (change C), transfers (change B), month preparation (change D).
