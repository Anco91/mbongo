/**
 * Wealth card view (spec 48): the single pure source of the numbers the
 * dashboard wealth card shows for a month. A past or current month shows
 * account balances (lines and total from the same balances); a future month
 * shows the month budget only (income − charges), never an account balance.
 *
 * @packageDocumentation
 */
import type { Account } from '../../schemas/account';
import type { Charge } from '../../schemas/charge';
import type { Income } from '../../schemas/income';
import type { Payment } from '../../schemas/payment';
import type { Transaction } from '../../schemas/transaction';
import type { Transfer } from '../../schemas/transfer';
import type { ConfirmedIncomeEntry } from '../../domain/income';
import { counterValue } from '../../domain/conversion';
import type { CurrencyConverter } from '../../domain/schedule';
import { computeRemainingToLive } from './remaining-to-live';
import { listNetWorthTerms, type NetWorthTerm } from './consolidated';
import { computeMonthPlan } from './month-journey';
import {
  computeMonthState,
  computeProjectedBalance,
  explainProjectedBalance,
  type ProjectionInput,
  type BalanceExplanation,
  type MonthState,
} from './projected-balance';

export interface WealthViewInput {
  accounts: Account[];
  transactions: Transaction[];
  transfers: Transfer[];
  payments: Payment[];
  charges: Charge[];
  incomes: Income[];
  confirmedIncome: ConfirmedIncomeEntry[];
  today: Date;
  /** Displayed month, `YYYY-MM`. */
  monthKey: string;
  /** CHF → EUR rate, or null when unknown. */
  rate: number | null;
  /** Saved start balances (spec 43); never shown for a future month. */
  startOverrides?: Record<string, number>;
  convert?: CurrencyConverter;
}

export interface WealthView {
  state: MonthState;
  /** `balances`: past/current month; `budget`: future month, no balance. */
  kind: 'balances' | 'budget';
  /** Lines of the card; empty for a future month. Same balances as the total. */
  terms: NetWorthTerm[];
  /** Consolidated EUR of `terms`; null for a future month or without a rate. */
  totalEur: number | null;
  /** Expected income and charges of the month; `remaining` = income − charges. */
  budget: { incomeTotal: number; chargesTotal: number; remaining: number };
  /** Household totals of the month from the same balances; null for a future month. */
  summary: WealthSummary | null;
  /** Breakdown per ACTIVE account id; empty for a future month. */
  explanations: Record<string, BalanceExplanation>;
}

/** Unpaid payments of earlier months on accounts anchored this month. */
export interface OverduePayments {
  count: number;
  /** EUR, CHF at the rate; null when a CHF payment has no rate. */
  totalEur: number | null;
  /** Sorted by `dueDate`, then id. */
  paymentIds: string[];
}

export interface WealthSummary {
  /**
   * Projected end balances of ACTIVE non-SAVINGS accounts (credit cards
   * included), EUR (`computeRemainingToLive` with no due charge); null when
   * a CHF account has no rate.
   */
  remainingToLiveEur: number | null;
  /** Same sum over ACTIVE SAVINGS accounts. */
  savingsEur: number | null;
  /**
   * PENDING payments of non-provisioned charges, due before the first day of
   * the month, on an account anchored by a start override (current/future
   * month). Past month: none.
   */
  overdue: OverduePayments;
}

const roundCents = (value: number): number => Math.round(value * 100) / 100 + 0;

/** Overdue payments of anchored accounts (current/future month only). */
function computeOverdue(
  input: ProjectionInput,
  state: MonthState
): OverduePayments {
  const anchored = state === 'past' ? {} : (input.startOverrides ?? {});
  const chargeById = new Map(input.charges.map((c) => [c.id, c]));
  const firstDay = `${input.monthKey}-01`;
  const overdue = input.payments
    .filter((p) => {
      const charge = chargeById.get(p.chargeId);
      return (
        p.status === 'PENDING' &&
        charge !== undefined &&
        !charge.provisioned &&
        p.dueDate.slice(0, 10) < firstDay &&
        charge.accountId in anchored
      );
    })
    .sort(
      (a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id)
    );
  const needsRate = overdue.some((p) => p.currency === 'CHF');
  const totalEur =
    needsRate && input.rate === null
      ? null
      : roundCents(
          overdue.reduce(
            (sum, p) =>
              sum +
              (p.currency === 'CHF' && input.rate !== null
                ? counterValue(p.amount, input.rate)
                : p.amount),
            0
          )
        );
  return {
    count: overdue.length,
    totalEur,
    paymentIds: overdue.map((p) => p.id),
  };
}

/** Savings of ACTIVE SAVINGS accounts in EUR; null when a CHF one lacks a rate. */
function computeSavings(
  accounts: Account[],
  balances: Record<string, number>,
  rate: number | null
): number | null {
  let total = 0;
  for (const account of accounts) {
    if (account.status !== 'ACTIVE' || account.accountType !== 'SAVINGS')
      continue;
    const balance = balances[account.id] ?? 0;
    if (account.currency === 'CHF') {
      if (rate === null) return null;
      total += counterValue(balance, rate);
    } else {
      total += balance;
    }
  }
  return roundCents(total);
}

/**
 * Numbers of the wealth card for a month. A future month never inherits an
 * account balance: only that month's income and charges are shown. Past and
 * current months show the (projected) balances, lines and total from the same
 * balances.
 */
export function computeWealthView(input: WealthViewInput): WealthView {
  const { monthKey, today } = input;
  const state = computeMonthState(monthKey, today);
  const plan = computeMonthPlan({
    monthKey,
    accounts: input.accounts,
    charges: input.charges,
    payments: input.payments,
    incomes: input.incomes,
    confirmedIncome: input.confirmedIncome,
    previousEndBalances: null,
    convert: input.convert,
  });
  const budget = {
    incomeTotal: plan.incomeTotal,
    chargesTotal: plan.chargesTotal,
    remaining: plan.remaining,
  };
  if (state === 'future') {
    return {
      state,
      kind: 'budget',
      terms: [],
      totalEur: null,
      budget,
      summary: null,
      explanations: {},
    };
  }
  const projectionInput: ProjectionInput = {
    accounts: input.accounts,
    transactions: input.transactions,
    transfers: input.transfers,
    payments: input.payments,
    charges: input.charges,
    incomes: input.incomes,
    today,
    monthKey,
    rate: input.rate,
    startOverrides: input.startOverrides,
  };
  const projection = computeProjectedBalance(projectionInput);
  const explanations: Record<string, BalanceExplanation> = {};
  for (const account of input.accounts) {
    const explanation = explainProjectedBalance(projectionInput, account.id);
    if (explanation) explanations[account.id] = explanation;
  }
  return {
    state,
    kind: 'balances',
    terms: listNetWorthTerms(input.accounts, projection.balances),
    totalEur: projection.totalEur,
    budget,
    summary: {
      remainingToLiveEur: computeRemainingToLive(
        input.accounts,
        projection.balances,
        0,
        input.rate
      ),
      savingsEur: computeSavings(
        input.accounts,
        projection.balances,
        input.rate
      ),
      overdue: computeOverdue(projectionInput, state),
    },
    explanations,
  };
}
