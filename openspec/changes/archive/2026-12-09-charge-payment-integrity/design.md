## Decisions (PM kickoff, AUTO-1)

- Delete of a charge with PAID or linked payments: refused 409; rejected cascade-and-orphan (current) and soft-delete (needs a column, a migration, a human gate). Soft stop = `endDate`.
- Dedupe key on schedule edit: month for monthly and INSTALLMENT (one payment per month), exact day otherwise; rejected unique constraint `(chargeId, dueDate)` (migration, and a monthly day edit moves the date).
- P3: refuse, do not auto-unlink; `POST .../unlink` already exists and is the explicit path.
- C5: one pure `checkChargeSchedule`, used by `createChargeSchema` (same messages) and by `ChargeService.update` on the merged charge; the due-day inline check in `update` is replaced by it.
- Remove loads payments with their transaction, deletes `AUTO_DEBIT_NOTE` transactions in the same transaction as the charge (only reachable for PENDING payments linked by the old P3 bug).
- No migration, no schema change.

## Reuse

`AUTO_DEBIT_NOTE`, `paymentDebitAction` (unchanged), `generatePayments`, `HttpError`.
