/**
 * Account integrity rules — pure functions (change C of the 2026-11-29 audit).
 *
 * A1: an account is closed only when nothing live still depends on it, and a
 * closed account takes no new charge, transaction, income or debit.
 * A2: currency and type are frozen once the account has history; no
 * self-settlement; status only changes through the close endpoint.
 * A3: a hard delete is refused when any record points at the account.
 *
 * @packageDocumentation
 */

/** Live items still depending on an account (counts), to decide a close. */
export interface AccountOpenItems {
  pendingPayments: number;
  activeCharges: number;
  estimatedTransfers: number;
  activeIncomes: number;
  activeCards: number;
}

/** Records pointing at an account (counts), to decide a delete or an edit. */
export interface AccountData {
  transactions: number;
  snapshots: number;
  transfers: number;
  charges: number;
  incomes: number;
  cards: number;
  monthStartBalances: number;
}

/** Stored fields an account edit is checked against. */
export interface AccountEditRef {
  id: string;
  currency: string;
  accountType: string;
  status: string;
}

/** Patch fields an account edit is checked on. */
export interface AccountEditInput {
  currency?: string;
  accountType?: string;
  linkedAccountId?: string | null;
  status?: string;
  closedAt?: string | null;
}

/**
 * Refusal when anything live still depends on the account, else null. The
 * message lists, in this order, only the non-zero kinds: `pending payments`,
 * `active charges`, `estimated transfers`, `active income sources`,
 * `active cards`.
 */
export function checkAccountClose(open: AccountOpenItems): string | null {
  void open;
  throw new Error('not implemented');
}

/**
 * Refusal when any record points at the account, else null. The message
 * starts with `Account has existing data` and lists, in this order, only the
 * non-zero kinds: `transactions`, `snapshots`, `transfers`, `charges`,
 * `income sources`, `settlement cards`, `month start balances`.
 */
export function checkAccountRemoval(data: AccountData): string | null {
  void data;
  throw new Error('not implemented');
}

/**
 * First refusal (or null) for an account edit, checked in this order:
 * 1. `linkedAccountId` equal to the account id → « An account cannot be its
 *    own settlement account »;
 * 2. `status` defined and different from the stored one, or `closedAt` a
 *    non-null string → « Use the close endpoint to change the account status »;
 * 3. `currency` or `accountType` defined and different from the stored one
 *    while `data` holds any transactions, snapshots, transfers, charges or
 *    incomes → « Currency and type cannot change once the account has
 *    history ». Equal values are not changes.
 */
export function checkAccountEdit(
  existing: AccountEditRef,
  input: AccountEditInput,
  data: AccountData
): string | null {
  void existing;
  void input;
  void data;
  throw new Error('not implemented');
}

/** `'Account is closed'` for a closed account, else null. */
export function checkAccountUsable(account: { status: string }): string | null {
  void account;
  throw new Error('not implemented');
}
