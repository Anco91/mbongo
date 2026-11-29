/**
 * Transfer Archive Domain Logic
 *
 * Un transfert clos (`CLOSED`) est rangé : masqué par défaut dans la liste.
 * Fonctions pures, sans état.
 *
 * @packageDocumentation
 */

import type { Transfer } from '../schemas/transfer';

/** Vrai si le transfert est clos. */
export function isTransferClosed(transfer: Pick<Transfer, 'status'>): boolean {
  return transfer.status === 'CLOSED';
}

/**
 * Transferts à afficher : tous si `showClosed`, sinon sans les clos.
 * L'ordre d'entrée est conservé, l'entrée n'est jamais modifiée.
 */
export function filterVisibleTransfers(
  transfers: Transfer[],
  showClosed: boolean
): Transfer[] {
  return showClosed
    ? [...transfers]
    : transfers.filter((transfer) => !isTransferClosed(transfer));
}

/**
 * Refusal reason when a transfer cannot be closed yet, else null.
 * Only a received (`COMPLETED`) transfer is closed; a closed one stays closed.
 * Stub: the Executor replaces the body.
 */
export function checkTransferClose(
  transfer: Pick<Transfer, 'status'>
): string | null {
  void transfer;
  throw new Error('not implemented');
}
