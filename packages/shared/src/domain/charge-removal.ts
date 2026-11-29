/**
 * Charge removal rule — a charge with payment history is never deleted.
 * Deleting it would erase its PAID payments and orphan their transactions. Pure.
 *
 * @packageDocumentation
 */

/** Payment fields used to decide whether a charge can be removed. */
export interface RemovablePayment {
  status: string;
  transactionId: string | null;
}

/**
 * Refusal message when any payment is PAID or linked to a transaction, else
 * null. The message tells the user to set an end date instead.
 */
export function checkChargeRemoval(
  payments: RemovablePayment[]
): string | null {
  const hasHistory = payments.some(
    (payment) => payment.status === 'PAID' || payment.transactionId !== null
  );
  return hasHistory
    ? 'This charge has paid or reconciled payments and cannot be deleted: set an end date instead'
    : null;
}
