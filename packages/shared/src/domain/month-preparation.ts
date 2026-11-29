/**
 * Month preparation rules — pure functions (change D of the 2026-11-29 audit).
 *
 * B4: a month can only be prepared inside a window around today.
 * M+1 entry: the dashboard offers the preparation of the current and of the
 * next month only.
 * B3: finishing the wizard records the start balance of the accounts, for a
 * month that has started.
 *
 * Advisor stub: the Executor replaces the bodies (they throw
 * `not implemented`) and keeps the exported names and signatures.
 *
 * @packageDocumentation
 */
import type { Account } from '../schemas/account';
import type { AccountBalances } from '../lib/calculation/month-journey';

/** Months allowed before and after the current month. */
export const PREPARE_WINDOW_MONTHS = 12;

/**
 * Refusal when `month` (`YYYY-MM`) is more than `PREPARE_WINDOW_MONTHS` months
 * before or after `currentMonth`, else null. Both bounds are allowed.
 * Message: `Month <month> cannot be prepared: allowed from <min> to <max>`
 * (`<min>` / `<max>` = the window bounds, `YYYY-MM`).
 * Example: current `2026-11` → window `2025-11` .. `2027-11`.
 */
export function checkPreparableMonth(
  month: string,
  currentMonth: string
): string | null {
  void month;
  void currentMonth;
  throw new Error('not implemented');
}

/**
 * True when `selectedMonth` is `currentMonth` or the month right after it:
 * the only two months whose dashboard card invites to prepare.
 * Example: current `2026-12` → `2026-12` and `2027-01` (year change).
 */
export function isPreparationEntryMonth(
  selectedMonth: string,
  currentMonth: string
): boolean {
  void selectedMonth;
  void currentMonth;
  throw new Error('not implemented');
}

/** One row of the body of `PUT /api/month-start-balances/{month}`. */
export interface StartBalanceRow {
  accountId: string;
  balance: number;
}

export interface StartBalancesToSaveInput {
  /** Month being prepared, `YYYY-MM`. */
  month: string;
  /** Month of today, `YYYY-MM`. */
  currentMonth: string;
  accounts: Account[];
  /** Suggested start balance per ACTIVE account (`suggestMonthStart`). */
  suggested: AccountBalances;
  /** Start balances already saved for the month. */
  saved: AccountBalances;
}

/**
 * Start balances to record when the wizard finishes: one row per ACTIVE
 * account that has no saved balance yet, in `accounts` order, `balance` =
 * `suggested[id]` (the account `openingBalance` when missing) rounded to 2
 * decimals. A saved balance is never rewritten; closed accounts are skipped.
 * Empty for a future month (`month > currentMonth`): its suggestion keeps
 * following the real flows until the month starts.
 */
export function startBalancesToSave(
  input: StartBalancesToSaveInput
): StartBalanceRow[] {
  void input;
  throw new Error('not implemented');
}
