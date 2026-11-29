/**
 * Change D (audit 2026-11-29) — month preparation rules (locked).
 * B4 window, M+1 entry, B3 start balances recorded by « Terminer ».
 */
import {
  PREPARE_WINDOW_MONTHS,
  checkPreparableMonth,
  isPreparationEntryMonth,
  saveMonthStartBalancesSchema,
  startBalancesToSave,
  type Account,
} from '@mbongo/shared';

const STAMP = '2026-01-01T12:00:00.000Z';

function account(
  over: Partial<Account> & Pick<Account, 'id' | 'name'>
): Account {
  return {
    bank: null,
    currency: 'EUR',
    accountType: 'CURRENT',
    memberId: null,
    overdraftLimit: 0,
    deferredCard: false,
    billingDay: null,
    linkedAccountId: null,
    openingBalance: 0,
    status: 'ACTIVE',
    closedAt: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...over,
  };
}

describe('checkPreparableMonth (B4)', () => {
  it('uses a window of 12 months', () => {
    expect(PREPARE_WINDOW_MONTHS).toBe(12);
  });

  it('accepts the current, the next and the previous month', () => {
    expect(checkPreparableMonth('2026-11', '2026-11')).toBeNull();
    expect(checkPreparableMonth('2026-12', '2026-11')).toBeNull();
    expect(checkPreparableMonth('2026-10', '2026-11')).toBeNull();
  });

  it('accepts both bounds of the window', () => {
    expect(checkPreparableMonth('2025-11', '2026-11')).toBeNull();
    expect(checkPreparableMonth('2027-11', '2026-11')).toBeNull();
  });

  it('refuses one month past either bound, naming the window', () => {
    expect(checkPreparableMonth('2027-12', '2026-11')).toBe(
      'Month 2027-12 cannot be prepared: allowed from 2025-11 to 2027-11'
    );
    expect(checkPreparableMonth('2025-10', '2026-11')).toBe(
      'Month 2025-10 cannot be prepared: allowed from 2025-11 to 2027-11'
    );
  });

  it('refuses absurd months', () => {
    expect(checkPreparableMonth('9999-12', '2026-11')).not.toBeNull();
    expect(checkPreparableMonth('0001-01', '2026-11')).not.toBeNull();
  });

  it('crosses the year boundary', () => {
    expect(checkPreparableMonth('2027-12', '2026-12')).toBeNull();
    expect(checkPreparableMonth('2028-01', '2026-12')).not.toBeNull();
    expect(checkPreparableMonth('2025-12', '2026-01')).toBeNull();
    expect(checkPreparableMonth('2024-12', '2026-01')).not.toBeNull();
  });
});

describe('isPreparationEntryMonth (M+1 entry)', () => {
  it('is true for the current and the next month only', () => {
    expect(isPreparationEntryMonth('2026-11', '2026-11')).toBe(true);
    expect(isPreparationEntryMonth('2026-12', '2026-11')).toBe(true);
    expect(isPreparationEntryMonth('2027-01', '2026-11')).toBe(false);
    expect(isPreparationEntryMonth('2026-10', '2026-11')).toBe(false);
  });

  it('rolls over the year end', () => {
    expect(isPreparationEntryMonth('2027-01', '2026-12')).toBe(true);
    expect(isPreparationEntryMonth('2027-02', '2026-12')).toBe(false);
  });
});

describe('startBalancesToSave (B3)', () => {
  const accounts = [
    account({ id: 'a-cur', name: 'Courant', openingBalance: 100 }),
    account({ id: 'a-sav', name: 'Épargne', accountType: 'SAVINGS' }),
    account({ id: 'a-old', name: 'Ancien', status: 'CLOSED' }),
  ];
  const base = {
    month: '2026-11',
    currentMonth: '2026-11',
    accounts,
    suggested: { 'a-cur': 1500.456, 'a-sav': 5000 },
    saved: {},
  };

  it('records the suggestion of each active account, rounded to cents', () => {
    expect(startBalancesToSave(base)).toEqual([
      { accountId: 'a-cur', balance: 1500.46 },
      { accountId: 'a-sav', balance: 5000 },
    ]);
  });

  it('never rewrites a saved balance', () => {
    expect(startBalancesToSave({ ...base, saved: { 'a-cur': 1400 } })).toEqual([
      { accountId: 'a-sav', balance: 5000 },
    ]);
  });

  it('is empty when every active account already has a saved balance', () => {
    expect(
      startBalancesToSave({
        ...base,
        saved: { 'a-cur': 1400, 'a-sav': 5000 },
      })
    ).toEqual([]);
  });

  it('skips closed accounts even when a suggestion exists', () => {
    const rows = startBalancesToSave({
      ...base,
      suggested: { ...base.suggested, 'a-old': 300 },
    });
    expect(rows.map((r) => r.accountId)).not.toContain('a-old');
  });

  it('falls back to the opening balance without a suggestion', () => {
    expect(startBalancesToSave({ ...base, suggested: {} })).toEqual([
      { accountId: 'a-cur', balance: 100 },
      { accountId: 'a-sav', balance: 0 },
    ]);
  });

  it('keeps a negative balance as is', () => {
    expect(
      startBalancesToSave({ ...base, suggested: { 'a-cur': -320, 'a-sav': 0 } })
    ).toEqual([
      { accountId: 'a-cur', balance: -320 },
      { accountId: 'a-sav', balance: 0 },
    ]);
  });

  it('records nothing for a future month', () => {
    expect(startBalancesToSave({ ...base, month: '2026-12' })).toEqual([]);
  });

  it('records for a past month', () => {
    expect(startBalancesToSave({ ...base, month: '2026-10' })).toHaveLength(2);
  });

  it('builds a body the save schema accepts', () => {
    const rows = startBalancesToSave(base);
    expect(
      saveMonthStartBalancesSchema.safeParse({ balances: rows }).success
    ).toBe(true);
  });
});
