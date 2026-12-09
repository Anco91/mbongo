/**
 * Change `wealth-card-month-truth` — explainProjectedBalance (locked).
 *
 * Fixture: `__tests__/stubs/budget-journey-fixture.ts` (today 2026-11-15).
 * Invariant on the three paths (saved start, today, past month end):
 * `end` equals `computeProjectedBalance(input).balances[id]` and
 * `start + Σ flows` equals `end` up to cent rounding.
 */
import {
  balanceAsOf,
  computeProjectedBalance,
  explainProjectedBalance,
  type Account,
  type BalanceExplanation,
  type Payment,
  type ProjectionInput,
  type Transaction,
  type Transfer,
} from '@mbongo/shared';
import {
  ACCOUNTS,
  A_CARD,
  A_OLD,
  CHARGES,
  INCOMES,
  PAYMENTS,
  P_PHONE_NOV,
  P_PHONE_NOV_PAID,
  RATE,
  TODAY,
  TR_PLANNED,
  T_CARD_1,
  T_CARD_2,
  T_PHONE_NOV,
  T_RENT_NOV,
  T_SALARY_DEC_EARLY,
  T_TR_PLAN_SRC,
} from './stubs/budget-journey-fixture';

const BASE_TX: Transaction[] = [T_RENT_NOV, T_SALARY_DEC_EARLY];

interface Options {
  monthKey?: string;
  accounts?: Account[];
  transactions?: Transaction[];
  transfers?: Transfer[];
  payments?: Payment[];
  startOverrides?: Record<string, number>;
}

function input(opts: Options = {}): ProjectionInput {
  return {
    accounts: opts.accounts ?? ACCOUNTS,
    transactions: opts.transactions ?? BASE_TX,
    transfers: opts.transfers ?? [],
    payments: opts.payments ?? PAYMENTS,
    charges: CHARGES,
    incomes: INCOMES,
    today: TODAY,
    monthKey: opts.monthKey ?? '2026-11',
    rate: RATE,
    startOverrides: opts.startOverrides,
  };
}

const sumFlows = (e: BalanceExplanation): number =>
  Object.values(e.flows).reduce((acc, v) => acc + v, 0);

function expectConsistent(projection: ProjectionInput): void {
  const { balances } = computeProjectedBalance(projection);
  for (const id of Object.keys(balances)) {
    const explanation = explainProjectedBalance(projection, id);
    expect(explanation).not.toBeNull();
    expect(explanation?.accountId).toBe(id);
    expect(explanation?.end).toBe(balances[id]);
    expect((explanation?.start ?? 0) + sumFlows(explanation!)).toBeCloseTo(
      balances[id],
      2
    );
  }
}

describe('explainProjectedBalance — invariant on every path', () => {
  it('matches the projection of a current month from today', () => {
    expectConsistent(input());
  });

  it('matches the projection of a current month anchored on saved starts', () => {
    expectConsistent(
      input({ startOverrides: { 'a-cur': 1000, 'a-joint': 300 } })
    );
  });

  it('matches the projection of a future month', () => {
    expectConsistent(input({ monthKey: '2026-12' }));
  });

  it('matches the projection of a past month', () => {
    expectConsistent(input({ monthKey: '2026-10' }));
  });

  it('matches with cards and planned transfers', () => {
    expectConsistent(
      input({
        accounts: [...ACCOUNTS, A_CARD],
        transactions: [...BASE_TX, T_CARD_1, T_CARD_2, T_TR_PLAN_SRC],
        transfers: [TR_PLANNED],
      })
    );
  });
});

describe('explainProjectedBalance — start', () => {
  it('starts from today on a non-anchored current month', () => {
    const account = ACCOUNTS.find((a) => a.id === 'a-cur')!;
    const explanation = explainProjectedBalance(input(), 'a-cur');
    expect(explanation?.startKind).toBe('today');
    expect(explanation?.start).toBe(balanceAsOf(account, BASE_TX, TODAY));
  });

  it('starts from the saved start on an anchored account', () => {
    const explanation = explainProjectedBalance(
      input({ startOverrides: { 'a-cur': 1000 } }),
      'a-cur'
    );
    expect(explanation?.startKind).toBe('saved');
    expect(explanation?.start).toBe(1000);
  });

  it('is the real month end with no flow for a past month', () => {
    const explanation = explainProjectedBalance(
      input({ monthKey: '2026-10' }),
      'a-joint'
    );
    expect(explanation?.startKind).toBe('monthEnd');
    expect(explanation?.start).toBe(explanation?.end);
    expect(Object.values(explanation!.flows).every((v) => v === 0)).toBe(true);
  });
});

describe('explainProjectedBalance — classification', () => {
  it('puts a confirmed and an unconfirmed income under income', () => {
    // Today path: Dec salary booked Nov 20 (4100) + Nov salary due (4000).
    expect(explainProjectedBalance(input(), 'a-chf')?.flows.income).toBe(8100);
  });

  it('puts a missing TARGET leg of an ESTIMATED transfer under transferIn', () => {
    const projection = input({
      transactions: [...BASE_TX, T_TR_PLAN_SRC],
      transfers: [TR_PLANNED],
    });
    expect(explainProjectedBalance(projection, 'a-cur')?.flows.transferIn).toBe(
      525
    );
  });

  it('puts a card settlement under card on both accounts', () => {
    const projection = input({
      accounts: [...ACCOUNTS, A_CARD],
      transactions: [...BASE_TX, T_CARD_1, T_CARD_2],
    });
    expect(explainProjectedBalance(projection, 'a-card')?.flows.card).toBe(300);
    expect(explainProjectedBalance(projection, 'a-cur')?.flows.card).toBe(-300);
  });

  it('puts the debit of a payment ticked paid under charge, with the PENDING ones', () => {
    const payments = PAYMENTS.map((p) =>
      p.id === P_PHONE_NOV.id ? P_PHONE_NOV_PAID : p
    );
    const explanation = explainProjectedBalance(
      input({
        payments,
        transactions: [...BASE_TX, T_PHONE_NOV],
        startOverrides: { 'a-cur': 1000 },
      }),
      'a-cur'
    );
    // -30 paid phone debit, -1200 November insurance still PENDING.
    expect(explanation?.flows.charge).toBe(-1230);
    expect(explanation?.flows.other).toBe(0);
  });

  it('puts a plain transaction under other', () => {
    const groceries: Transaction = {
      ...T_RENT_NOV,
      id: 't-groceries',
      accountId: 'a-cur',
      amount: -45.5,
      date: '2026-11-08T12:00:00.000Z',
    };
    const explanation = explainProjectedBalance(
      input({
        transactions: [...BASE_TX, groceries],
        startOverrides: { 'a-cur': 1000 },
      }),
      'a-cur'
    );
    expect(explanation?.flows.other).toBe(-45.5);
  });
});

describe('explainProjectedBalance — no line', () => {
  it('is null for a closed account', () => {
    expect(
      explainProjectedBalance(
        input({ accounts: [...ACCOUNTS, A_OLD] }),
        'a-old'
      )
    ).toBeNull();
  });

  it('is null for an unknown account', () => {
    expect(explainProjectedBalance(input(), 'nope')).toBeNull();
  });
});
