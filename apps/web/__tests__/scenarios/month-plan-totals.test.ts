/**
 * Change D (audit 2026-11-29) — recap and plan share one total (locked).
 * Fixture of spec 39 (`month-journey-fixture`): December 2026, only the rent
 * is persisted; insurance 60, TV 250 and gym 20 are scheduled, not persisted.
 *
 * B1: the recap used `computeMonthlyBudget` over the persisted payments only
 * (900); the dashboard uses `computeMonthPlan` (1230). The recap now reads the
 * plan, so the plan exposes the payments / provisions split.
 *
 * B2: characterization (green today, kept as a guard). Decision: the scheduled
 * reconstruction of past months is intended, a charge never appears before its
 * own start month nor after its end.
 */
import {
  computeMonthPlan,
  computeMonthlyBudget,
  expectedMonthPayments,
} from '@mbongo/shared';
import {
  ACCOUNTS,
  CHARGES,
  INCOMES,
  PAYMENTS,
  X,
} from '../stubs/month-journey-fixture';

function plan(monthKey: string): ReturnType<typeof computeMonthPlan> {
  return computeMonthPlan({
    monthKey,
    accounts: ACCOUNTS,
    charges: CHARGES,
    payments: PAYMENTS,
    incomes: INCOMES,
    confirmedIncome: [],
    previousEndBalances: null,
  });
}

describe('B1 — plan exposes the recap split', () => {
  it('splits the charges total into payments and provisions', () => {
    const p = plan(X);
    expect(p.paymentsTotal).toBe(1230);
    expect(p.provisionsTotal).toBe(0);
    expect(p.paymentsTotal + p.provisionsTotal).toBeCloseTo(p.chargesTotal, 2);
  });

  it('counts the scheduled payments the persisted ones miss', () => {
    const persistedOnly = computeMonthlyBudget(
      CHARGES,
      PAYMENTS,
      new Date(2026, 11, 1)
    );
    expect(plan(X).chargesTotal).toBeGreaterThan(persistedOnly.total);
    expect(plan(X).remaining).toBe(1770);
  });
});

describe('B2 — scheduled payments stay inside the life of a charge', () => {
  const ids = (month: string): string[] =>
    expectedMonthPayments(CHARGES, PAYMENTS, month).map((p) => p.chargeId);

  it('does not invent the December TV before December', () => {
    expect(ids('2026-11')).not.toContain('c-tv');
    expect(ids('2026-06')).not.toContain('c-tv');
  });

  it('does not keep ended or one-off charges after their month', () => {
    expect(ids('2027-01')).not.toContain('c-tv');
    expect(ids('2027-01')).not.toContain('c-gym');
  });
});
