/**
 * Change `wealth-card-month-truth` — the December wealth card (locked).
 *
 * Fixture: `__tests__/stubs/december-household-fixture.ts`. Today = 2026-12-09,
 * every account anchored on its saved December start.
 * Rules:
 * - the remaining to live and the savings come from the projected end-of-month
 *   balances (saved starts included), never from today's balances (D1);
 * - overdue = PENDING, non-provisioned, due before the month, on an anchored
 *   account; it never changes an anchored balance (D2);
 * - each account line is explained: start + flows = end (D3);
 * - a payment in another currency than its account is converted (D5).
 */
import {
  computeProjectedBalance,
  computeWealthView,
  explainProjectedBalance,
  type Payment,
  type ProjectionInput,
  type WealthViewInput,
} from '@mbongo/shared';
import {
  ACCOUNTS,
  CHARGES,
  INCOMES,
  MONTH,
  PAYMENTS,
  P_CHF_NOV,
  P_CHF_ON_EUR_DEC,
  P_EUR_ON_CHF_DEC,
  RATE,
  START_OVERRIDES,
  TODAY,
  TRANSACTIONS,
} from '../stubs/december-household-fixture';

interface Options {
  monthKey?: string;
  payments?: Payment[];
  rate?: number | null;
  startOverrides?: Record<string, number>;
}

function projectionInput(opts: Options = {}): ProjectionInput {
  return {
    accounts: ACCOUNTS,
    transactions: TRANSACTIONS,
    transfers: [],
    payments: opts.payments ?? PAYMENTS,
    charges: CHARGES,
    incomes: INCOMES,
    today: TODAY,
    monthKey: opts.monthKey ?? MONTH,
    rate: opts.rate === undefined ? RATE : opts.rate,
    startOverrides: opts.startOverrides ?? START_OVERRIDES,
  };
}

function view(opts: Options = {}) {
  const input: WealthViewInput = {
    ...projectionInput(opts),
    confirmedIncome: TRANSACTIONS.filter((t) => t.incomeId).map((t) => ({
      incomeId: t.incomeId ?? null,
      budgetMonth: t.budgetMonth ?? null,
      amount: t.amount,
    })),
  };
  return computeWealthView(input);
}

describe('December projection of the household', () => {
  it('ends the overdrawn current account at -558.52 from its saved start', () => {
    const { balances } = computeProjectedBalance(projectionInput());
    expect(balances['d-cur']).toBe(-558.52);
    expect(balances['d-joint']).toBe(1409.71);
    expect(balances['d-chf']).toBe(120);
  });

  it('ignores November PENDING payments on an anchored account', () => {
    const decemberOnly = PAYMENTS.filter((p) => p.dueDate >= '2026-12');
    expect(
      computeProjectedBalance(projectionInput({ payments: decemberOnly }))
        .balances
    ).toEqual(computeProjectedBalance(projectionInput()).balances);
  });
});

describe('explainProjectedBalance — December current account', () => {
  it('gives the saved start, the two transfers and the December charges', () => {
    expect(explainProjectedBalance(projectionInput(), 'd-cur')).toEqual({
      accountId: 'd-cur',
      start: -2578,
      startKind: 'saved',
      flows: {
        income: 0,
        transferIn: 4972.38,
        transferOut: -1404,
        charge: -1548.9,
        card: 0,
        other: 0,
      },
      end: -558.52,
    });
  });

  it('classifies a confirmed salary as income on the CHF account', () => {
    const explanation = explainProjectedBalance(projectionInput(), 'd-chf');
    expect(explanation?.flows.income).toBe(5200);
    expect(explanation?.flows.transferOut).toBe(-5080);
    expect(explanation?.end).toBe(120);
  });
});

describe('WealthView.summary — December', () => {
  it('sums the projected non-savings balances in EUR as the remaining to live', () => {
    expect(view().summary?.remainingToLiveEur).toBe(979.59);
  });

  it('sums the projected savings apart', () => {
    expect(view().summary?.savingsEur).toBe(3658);
  });

  it('starts from the saved start, not from today', () => {
    const withoutAnchor = view({ startOverrides: {} }).summary;
    expect(view().summary?.remainingToLiveEur).not.toBe(
      withoutAnchor?.remainingToLiveEur
    );
  });

  it('is unknown without a rate when a CHF account counts', () => {
    const summary = view({ rate: null }).summary;
    expect(summary?.remainingToLiveEur).toBeNull();
    expect(summary?.savingsEur).toBeNull();
  });

  it('is null for a future month', () => {
    const future = view({ monthKey: '2027-01' });
    expect(future.summary).toBeNull();
    expect(future.explanations).toEqual({});
  });
});

describe('WealthView.summary.overdue — November payments left PENDING', () => {
  it('counts the non-provisioned PENDING payments due before the month on an anchored account', () => {
    expect(view().summary?.overdue).toEqual({
      count: 2,
      totalEur: 745.36,
      paymentIds: ['p-cover-nov', 'p-tax-nov'],
    });
  });

  it('converts a CHF overdue payment at the rate', () => {
    const overdue = view({ payments: [...PAYMENTS, P_CHF_NOV] }).summary
      ?.overdue;
    expect(overdue?.count).toBe(3);
    expect(overdue?.totalEur).toBe(798.86);
    expect(overdue?.paymentIds).toEqual([
      'p-cover-nov',
      'p-chf-nov',
      'p-tax-nov',
    ]);
  });

  it('has no EUR total without a rate when a CHF payment is overdue', () => {
    const overdue = view({ payments: [...PAYMENTS, P_CHF_NOV], rate: null })
      .summary?.overdue;
    expect(overdue?.count).toBe(3);
    expect(overdue?.totalEur).toBeNull();
  });

  it('leaves out an account without a saved start (its projection already deducts them)', () => {
    const { 'd-cur': _dropped, ...others } = START_OVERRIDES;
    void _dropped;
    expect(view({ startOverrides: others }).summary?.overdue).toEqual({
      count: 0,
      totalEur: 0,
      paymentIds: [],
    });
  });

  it('is empty for a past month', () => {
    expect(view({ monthKey: '2026-11' }).summary?.overdue.count).toBe(0);
  });
});

describe('WealthView.explanations', () => {
  it('explains every active account with the balance of its line', () => {
    const result = view();
    const ids = ACCOUNTS.map((a) => a.id).sort();
    expect(Object.keys(result.explanations).sort()).toEqual(ids);
    for (const term of result.terms) {
      expect(result.explanations[term.accountId].end).toBe(term.balance);
    }
  });
});

describe('D5 — payment in another currency than its account', () => {
  it('converts a CHF payment on an EUR account at the rate', () => {
    const payments = [...PAYMENTS, P_CHF_ON_EUR_DEC];
    const input = projectionInput({ payments });
    expect(computeProjectedBalance(input).balances['d-cur']).toBe(-569.22);
    expect(explainProjectedBalance(input, 'd-cur')?.flows.charge).toBe(-1559.6);
  });

  it('converts an EUR payment on a CHF account by dividing by the rate', () => {
    const payments = [...PAYMENTS, P_EUR_ON_CHF_DEC];
    const { balances } = computeProjectedBalance(projectionInput({ payments }));
    expect(balances['d-chf']).toBe(20);
  });

  it('subtracts the raw amount without a rate', () => {
    const payments = [...PAYMENTS, P_CHF_ON_EUR_DEC];
    const { balances } = computeProjectedBalance(
      projectionInput({ payments, rate: null })
    );
    expect(balances['d-cur']).toBe(-568.52);
  });
});
