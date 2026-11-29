/**
 * Account integrity rules — pure functions (change C of the 2026-11-29 audit).
 *
 * A1: close guard and closed-account guard. A2: edit guard. A3: delete guard.
 *
 * @module Tests/Accounts/AccountIntegrity
 */
import {
  checkAccountClose,
  checkAccountEdit,
  checkAccountRemoval,
  checkAccountUsable,
  type AccountData,
  type AccountEditRef,
  type AccountOpenItems,
} from '@mbongo/shared';

const NO_OPEN: AccountOpenItems = {
  pendingPayments: 0,
  activeCharges: 0,
  estimatedTransfers: 0,
  activeIncomes: 0,
  activeCards: 0,
};

const NO_DATA: AccountData = {
  transactions: 0,
  snapshots: 0,
  transfers: 0,
  charges: 0,
  incomes: 0,
  cards: 0,
  monthStartBalances: 0,
};

const ACCOUNT: AccountEditRef = {
  id: 'acc-1',
  currency: 'CHF',
  accountType: 'CURRENT',
  status: 'ACTIVE',
};

describe('checkAccountClose (A1)', () => {
  it('allows closing an account nothing live depends on', () => {
    expect(checkAccountClose(NO_OPEN)).toBeNull();
  });

  it.each([
    ['pendingPayments', /pending payments/],
    ['activeCharges', /active charges/],
    ['estimatedTransfers', /estimated transfers/],
    ['activeIncomes', /active income sources/],
    ['activeCards', /active cards/],
  ] as const)(
    'refuses when %s is not zero, naming only that kind',
    (key, re) => {
      const reason = checkAccountClose({ ...NO_OPEN, [key]: 2 });
      expect(reason).toEqual(expect.stringMatching(re));
      expect(reason).toEqual(expect.stringMatching(/cannot be closed/i));
    }
  );

  it('lists every non-zero kind and omits the others', () => {
    const reason = checkAccountClose({
      ...NO_OPEN,
      pendingPayments: 1,
      activeCards: 1,
    }) as string;
    expect(reason).toMatch(/pending payments/);
    expect(reason).toMatch(/active cards/);
    expect(reason).not.toMatch(/active charges/);
    expect(reason).not.toMatch(/estimated transfers/);
  });
});

describe('checkAccountUsable (A1)', () => {
  it('refuses a closed account', () => {
    expect(checkAccountUsable({ status: 'CLOSED' })).toBe('Account is closed');
  });

  it('allows an active account', () => {
    expect(checkAccountUsable({ status: 'ACTIVE' })).toBeNull();
  });
});

describe('checkAccountEdit (A2)', () => {
  it('allows a harmless edit', () => {
    expect(
      checkAccountEdit(ACCOUNT, { name: 'x' } as never, NO_DATA)
    ).toBeNull();
  });

  it('refuses an account settling itself', () => {
    expect(
      checkAccountEdit(ACCOUNT, { linkedAccountId: 'acc-1' }, NO_DATA)
    ).toBe('An account cannot be its own settlement account');
  });

  it('allows another settlement account or none', () => {
    expect(
      checkAccountEdit(ACCOUNT, { linkedAccountId: 'acc-2' }, NO_DATA)
    ).toBeNull();
    expect(
      checkAccountEdit(ACCOUNT, { linkedAccountId: null }, NO_DATA)
    ).toBeNull();
  });

  it('refuses a status change, in both directions', () => {
    const msg = 'Use the close endpoint to change the account status';
    expect(checkAccountEdit(ACCOUNT, { status: 'CLOSED' }, NO_DATA)).toBe(msg);
    expect(
      checkAccountEdit(
        { ...ACCOUNT, status: 'CLOSED' },
        { status: 'ACTIVE' },
        NO_DATA
      )
    ).toBe(msg);
  });

  it('refuses a hand-set closing date', () => {
    expect(
      checkAccountEdit(
        ACCOUNT,
        { closedAt: '2026-11-01T00:00:00.000Z' },
        NO_DATA
      )
    ).toBe('Use the close endpoint to change the account status');
  });

  it('ignores an unchanged status and a null closing date', () => {
    expect(
      checkAccountEdit(ACCOUNT, { status: 'ACTIVE', closedAt: null }, NO_DATA)
    ).toBeNull();
  });

  it.each([
    ['transactions'],
    ['snapshots'],
    ['transfers'],
    ['charges'],
    ['incomes'],
  ] as const)('freezes currency and type once there are %s', (key) => {
    const data = { ...NO_DATA, [key]: 1 };
    const msg = 'Currency and type cannot change once the account has history';
    expect(checkAccountEdit(ACCOUNT, { currency: 'EUR' }, data)).toBe(msg);
    expect(checkAccountEdit(ACCOUNT, { accountType: 'SAVINGS' }, data)).toBe(
      msg
    );
  });

  it('allows changing currency and type with no history', () => {
    expect(
      checkAccountEdit(
        ACCOUNT,
        { currency: 'EUR', accountType: 'SAVINGS' },
        NO_DATA
      )
    ).toBeNull();
  });

  it('allows re-sending the same currency and type on an account with history', () => {
    expect(
      checkAccountEdit(
        ACCOUNT,
        { currency: 'CHF', accountType: 'CURRENT' },
        { ...NO_DATA, transactions: 3 }
      )
    ).toBeNull();
  });

  it('does not freeze month start balances or settlement cards alone', () => {
    expect(
      checkAccountEdit(
        ACCOUNT,
        { currency: 'EUR' },
        { ...NO_DATA, cards: 1, monthStartBalances: 2 }
      )
    ).toBeNull();
  });
});

describe('checkAccountRemoval (A3)', () => {
  it('allows deleting an account nothing points at', () => {
    expect(checkAccountRemoval(NO_DATA)).toBeNull();
  });

  it.each([
    ['transactions', /transactions/],
    ['snapshots', /snapshots/],
    ['transfers', /transfers/],
    ['charges', /charges/],
    ['incomes', /income sources/],
    ['cards', /settlement cards/],
    ['monthStartBalances', /month start balances/],
  ] as const)('refuses when %s is not zero', (key, re) => {
    const reason = checkAccountRemoval({ ...NO_DATA, [key]: 1 });
    expect(reason).toEqual(expect.stringMatching(/^Account has existing data/));
    expect(reason).toEqual(expect.stringMatching(re));
  });
});
