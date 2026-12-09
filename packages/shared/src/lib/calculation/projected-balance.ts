/**
 * Projected balance: household balances at the end of a month, real for a
 * past month, real-to-date plus expected flows for the current or a future one.
 *
 * @packageDocumentation
 */
import { format } from 'date-fns';
import { cardBilling } from '../../domain/card-billing';
import { balanceAsOf } from '../../domain/balance';
import { counterValue } from '../../domain/conversion';
import { computeMonthExpectedIncome } from '../../domain/income';
import type { Account } from '../../schemas/account';
import type { Charge } from '../../schemas/charge';
import type { Income } from '../../schemas/income';
import type { Payment } from '../../schemas/payment';
import type { Transaction } from '../../schemas/transaction';
import type { Transfer } from '../../schemas/transfer';
import { computeConsolidatedBalance } from './consolidated';
import { transferLegAmount } from './sankey';

export type MonthState = 'past' | 'current' | 'future';

export interface ProjectionInput {
  accounts: Account[];
  transactions: Transaction[];
  transfers: Transfer[];
  payments: Payment[];
  charges: Charge[];
  incomes: Income[];
  today: Date;
  /** Target month, `YYYY-MM`. */
  monthKey: string;
  /** CHF → EUR rate, or null when unknown. */
  rate: number | null;
  /**
   * Saved start balance per account id. For a current/future month an ACTIVE
   * account listed here is anchored: start + flows dated in `monthKey` only.
   */
  startOverrides?: Record<string, number>;
}

export interface ProjectedBalance {
  state: MonthState;
  /** ACTIVE accounts only, native currency, at the end of `monthKey`. */
  balances: Record<string, number>;
  /** Consolidated EUR; null without a rate. */
  totalEur: number | null;
}

/** Category of a projected flow (spec `wealth-card-month-truth`). */
export type FlowCategory =
  'income' | 'transferIn' | 'transferOut' | 'charge' | 'card' | 'other';

/** Where the end-of-month balance of one account comes from. */
export interface BalanceExplanation {
  accountId: string;
  /** Saved start (anchored), today's balance, or the real end of a past month. */
  start: number;
  startKind: 'saved' | 'today' | 'monthEnd';
  /** Signed sum per category, native currency, cent-rounded; every key present (0 when none). */
  flows: Record<FlowCategory, number>;
  /** Equals `computeProjectedBalance(input).balances[accountId]`. */
  end: number;
}

const MONTH_LENGTH = 7;
const DAY_LENGTH = 10;
/** Lexicographic upper bound of any day of a `YYYY-MM` month. */
const LAST_DAY_SUFFIX = '-31';

const toMonth = (iso: string): string => iso.slice(0, MONTH_LENGTH);
const toDay = (iso: string): string => iso.slice(0, DAY_LENGTH);

/** `past`, `current` or `future` compared with the UTC month of `today`. */
export function computeMonthState(monthKey: string, today: Date): MonthState {
  const current = toMonth(today.toISOString());
  if (monthKey < current) return 'past';
  return monthKey === current ? 'current' : 'future';
}

/** Last day (UTC, noon) of a `YYYY-MM` month. */
function endOfMonthDate(monthKey: string): Date {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0, 12));
}

/** Month keys from `from` to `to` included. */
function monthsBetween(from: string, to: string): string[] {
  const keys: string[] = [];
  let [year, month] = from.split('-').map(Number);
  let key = from;
  while (key <= to) {
    keys.push(key);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
    key = `${year}-${String(month).padStart(2, '0')}`;
  }
  return keys;
}

type Flows = Record<FlowCategory, number>;

/** Signed amounts to add per account id, split by category. */
type Deltas = Map<string, Flows>;

const emptyFlows = (): Flows => ({
  income: 0,
  transferIn: 0,
  transferOut: 0,
  charge: 0,
  card: 0,
  other: 0,
});

function addDelta(
  deltas: Deltas,
  accountId: string,
  category: FlowCategory,
  amount: number
): void {
  const flows = deltas.get(accountId) ?? emptyFlows();
  deltas.set(accountId, { ...flows, [category]: flows[category] + amount });
}

/** Sum of every category of an account's flows (0 when none). */
function totalOf(deltas: Deltas, accountId: string): number {
  const flows = deltas.get(accountId);
  return flows ? Object.values(flows).reduce((acc, v) => acc + v, 0) : 0;
}

/** Category of a transaction, first match wins. */
function classifyTransaction(
  tx: Transaction,
  paymentTransactionIds: Set<string>
): FlowCategory {
  if (tx.incomeId) return 'income';
  if (tx.transferRole === 'SOURCE') return 'transferOut';
  if (tx.transferRole === 'TARGET') return 'transferIn';
  return paymentTransactionIds.has(tx.id) ? 'charge' : 'other';
}

/** Payment amount in its account currency (D5); raw without a rate. */
function inAccountCurrency(
  payment: Payment,
  account: Account | undefined,
  rate: number | null
): number {
  if (!account || rate === null || payment.currency === account.currency)
    return payment.amount;
  return payment.currency === 'CHF'
    ? counterValue(payment.amount, rate)
    : payment.amount / rate;
}

/** Lower bounds (exclusive days, inclusive month) of the flows counted. */
interface FlowWindow {
  /** Transactions dated strictly after this day. */
  txAfter: string;
  /** Payments, transfers and card billings dated strictly after this day. */
  after: string;
  /** First month of the unconfirmed incomes. */
  fromMonth: string;
}

/** Real-to-date path: flows after today, overdue items included. */
function sinceToday(input: ProjectionInput): FlowWindow {
  return {
    txAfter: toDay(input.today.toISOString()),
    after: '',
    fromMonth: toMonth(input.today.toISOString()),
  };
}

/** Anchored path: flows of the target month only (`-00` sorts before `-01`). */
function monthOnly(input: ProjectionInput): FlowWindow {
  return {
    txAfter: `${input.monthKey}-00`,
    after: `${input.monthKey}-00`,
    fromMonth: input.monthKey,
  };
}

/** Cash flows inside the window, up to the end of `monthKey`. */
function futureFlows(input: ProjectionInput, window: FlowWindow): Deltas {
  const { transactions, monthKey } = input;
  const lastDay = `${monthKey}${LAST_DAY_SUFFIX}`;
  const deltas: Deltas = new Map();
  const paymentTransactionIds = new Set(
    input.payments.flatMap((p) => (p.transactionId ? [p.transactionId] : []))
  );

  // 1. Transactions dated after today (confirmed income, SOURCE legs, ahead).
  for (const tx of transactions) {
    const day = toDay(tx.date);
    if (day > window.txAfter && day <= lastDay)
      addDelta(
        deltas,
        tx.accountId,
        classifyTransaction(tx, paymentTransactionIds),
        tx.amount
      );
  }

  // 2. Due incomes not confirmed yet, at their planned amount.
  const confirmed = transactions
    .filter((tx) => tx.incomeId && tx.amount > 0)
    .map((tx) => ({
      incomeId: tx.incomeId ?? null,
      budgetMonth: tx.budgetMonth ?? null,
      amount: tx.amount,
    }));
  const incomeAccount = new Map(input.incomes.map((i) => [i.id, i.accountId]));
  for (const key of monthsBetween(window.fromMonth, monthKey)) {
    const { entries } = computeMonthExpectedIncome(
      input.incomes,
      confirmed,
      key
    );
    for (const entry of entries) {
      const accountId = incomeAccount.get(entry.incomeId);
      if (!entry.confirmed && accountId)
        addDelta(deltas, accountId, 'income', entry.amount);
    }
  }

  // 3. PENDING payments due by the end of the month, overdue and provisioned included.
  const chargeAccount = new Map(input.charges.map((c) => [c.id, c.accountId]));
  const accountById = new Map(input.accounts.map((a) => [a.id, a]));
  for (const payment of input.payments) {
    const accountId = chargeAccount.get(payment.chargeId);
    if (payment.status !== 'PENDING' || !accountId) continue;
    const due = toDay(payment.dueDate);
    if (due > window.after && due <= lastDay)
      addDelta(
        deltas,
        accountId,
        'charge',
        -inAccountCurrency(payment, accountById.get(accountId), input.rate)
      );
  }

  return deltas;
}

/** Transfer and card flows inside the window. */
function settlementFlows(input: ProjectionInput, window: FlowWindow): Deltas {
  const deltas: Deltas = new Map();
  const { accounts, transactions, today, monthKey } = input;
  const lastDay = `${monthKey}${LAST_DAY_SUFFIX}`;
  const byId = new Map(accounts.map((a) => [a.id, a]));

  // 4. ESTIMATED transfers whose TARGET leg is not booked yet.
  const withTarget = new Set(
    transactions
      .filter((t) => t.transferRole === 'TARGET')
      .map((t) => t.transferId)
  );
  for (const tr of input.transfers) {
    const source = byId.get(tr.sourceAccountId);
    const target =
      tr.targetAccountId === null ? undefined : byId.get(tr.targetAccountId);
    if (tr.status !== 'ESTIMATED' || withTarget.has(tr.id) || !target) continue;
    const sentDay = toDay(tr.sentAt);
    if (sentDay <= window.after || sentDay > lastDay) continue;
    const amount = transferLegAmount(
      tr,
      source?.currency ?? target.currency,
      target.currency,
      tr.rateEstimated
    );
    addDelta(deltas, target.id, 'transferIn', amount);
  }

  // 5. Next billing of each credit card linked to a settlement account.
  for (const card of accounts) {
    if (card.accountType !== 'CREDIT_CARD' || !card.linkedAccountId) continue;
    const own = transactions.filter((t) => t.accountId === card.id);
    const billing = cardBilling(card, own, today);
    if (!billing.nextBillingDate || billing.encours <= 0) continue;
    const billingDay = format(billing.nextBillingDate, 'yyyy-MM-dd');
    if (billingDay <= window.after || billingDay > lastDay) continue;
    addDelta(deltas, card.id, 'card', billing.encours);
    addDelta(deltas, card.linkedAccountId, 'card', -billing.encours);
  }
  return deltas;
}

/** All flows of a window (cash flows, then transfers and cards). */
function windowFlows(input: ProjectionInput, window: FlowWindow): Deltas {
  const deltas = futureFlows(input, window);
  for (const [id, flows] of settlementFlows(input, window))
    for (const category of Object.keys(flows) as FlowCategory[])
      if (flows[category] !== 0)
        addDelta(deltas, id, category, flows[category]);
  return deltas;
}

/** Rounds to the cent; `+ 0` turns -0 into 0. Shared with `wealth-view.ts`. */
export const roundCents = (value: number): number =>
  Math.round(value * 100) / 100 + 0;

/** Start, kind and flows of one account on the path the projection takes. */
interface AccountPath {
  start: number;
  startKind: BalanceExplanation['startKind'];
  deltas: Deltas;
}

/** Paths of a projection: window flows, shared by balances and explanations. */
function projectionPaths(input: ProjectionInput): {
  state: MonthState;
  pathOf: (account: Account) => AccountPath;
} {
  const { transactions, today, monthKey } = input;
  const state = computeMonthState(monthKey, today);
  const asOf = state === 'past' ? endOfMonthDate(monthKey) : today;
  const overrides = state === 'past' ? {} : (input.startOverrides ?? {});
  const active = input.accounts.filter((a) => a.status === 'ACTIVE');
  const none: Deltas = new Map();
  const deltas =
    state === 'past' ? none : windowFlows(input, sinceToday(input));
  const anchoredDeltas = active.some((a) => a.id in overrides)
    ? windowFlows(input, monthOnly(input))
    : none;
  const pathOf = (account: Account): AccountPath => {
    if (account.id in overrides)
      return {
        start: overrides[account.id],
        startKind: 'saved',
        deltas: anchoredDeltas,
      };
    return {
      start: balanceAsOf(account, transactions, asOf),
      startKind: state === 'past' ? 'monthEnd' : 'today',
      deltas,
    };
  };
  return { state, pathOf };
}

export function computeProjectedBalance(
  input: ProjectionInput
): ProjectedBalance {
  const { accounts, today, rate } = input;
  const { state, pathOf } = projectionPaths(input);

  const balances: Record<string, number> = {};
  for (const account of accounts.filter((a) => a.status === 'ACTIVE')) {
    const path = pathOf(account);
    balances[account.id] = roundCents(
      path.start + totalOf(path.deltas, account.id)
    );
  }

  const { totalEur } = computeConsolidatedBalance(
    accounts,
    balances,
    [],
    rate ? { rate, rateDate: today.toISOString() } : null
  );
  return { state, balances, totalEur };
}

/**
 * Breakdown of one ACTIVE account's projected balance: `start` + Σ `flows`
 * = `end` (cent rounding aside), `end` equal to `computeProjectedBalance`.
 * Classification, first match wins. Transaction: `incomeId` → income;
 * `transferRole` SOURCE → transferOut, TARGET → transferIn; id equal to a
 * payment's `transactionId` → charge; else other. Unconfirmed due income →
 * income. PENDING payment → charge. Missing TARGET leg of an ESTIMATED
 * transfer → transferIn. Next card settlement → card (card and settlement
 * account). Past month: start = real month end, all flows 0.
 *
 * @returns null when the account is unknown or not ACTIVE
 */
export function explainProjectedBalance(
  input: ProjectionInput,
  accountId: string
): BalanceExplanation | null {
  const account = input.accounts.find((a) => a.id === accountId);
  if (!account || account.status !== 'ACTIVE') return null;
  const { start, startKind, deltas } = projectionPaths(input).pathOf(account);
  const raw = deltas.get(accountId) ?? emptyFlows();
  const flows = emptyFlows();
  for (const category of Object.keys(raw) as FlowCategory[])
    flows[category] = roundCents(raw[category]);
  return {
    accountId,
    start,
    startKind,
    flows,
    end: roundCents(start + totalOf(deltas, accountId)),
  };
}
