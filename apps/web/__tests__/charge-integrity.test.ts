/**
 * Locked tests for change `charge-payment-integrity` (pure rules):
 * C2 payment dedupe on schedule edit, C4 removal guard, C5 schedule checks,
 * P3 status change of a reconciled payment.
 *
 * @module Tests/Charges/ChargeIntegrity
 */
import {
  checkChargeRemoval,
  checkChargeSchedule,
  checkPaymentStatusChange,
  dedupeGeneratedPayments,
  type ChargeScheduleFields,
  type CreatePaymentInput,
} from '@mbongo/shared';

const payment = (dueDate: string): CreatePaymentInput => ({
  chargeId: 'c1',
  amount: 100,
  currency: 'CHF',
  dueDate,
  status: 'PENDING',
});

describe('dedupeGeneratedPayments (C2)', () => {
  const monthly = {
    type: 'FIXED_RECURRING' as const,
    frequency: 'monthly' as const,
  };

  it('drops a monthly payment whose month already holds a kept payment, whatever the day', () => {
    const generated = [
      payment('2026-11-15T00:00:00.000Z'),
      payment('2026-12-15T00:00:00.000Z'),
    ];
    const kept = [{ dueDate: '2026-11-05T00:00:00.000Z' }];
    expect(dedupeGeneratedPayments(generated, kept, monthly)).toEqual([
      payment('2026-12-15T00:00:00.000Z'),
    ]);
  });

  it('matches INSTALLMENT charges by month too', () => {
    const generated = [
      payment('2026-09-25T00:00:00.000Z'),
      payment('2026-10-25T00:00:00.000Z'),
    ];
    const kept = [{ dueDate: '2026-09-20T00:00:00.000Z' }];
    expect(
      dedupeGeneratedPayments(generated, kept, {
        type: 'INSTALLMENT',
        frequency: null,
      })
    ).toEqual([payment('2026-10-25T00:00:00.000Z')]);
  });

  it('matches weekly charges on the exact day only', () => {
    const generated = [
      payment('2026-11-02T00:00:00.000Z'),
      payment('2026-11-09T00:00:00.000Z'),
    ];
    const kept = [{ dueDate: '2026-11-02T00:00:00.000Z' }];
    expect(
      dedupeGeneratedPayments(generated, kept, {
        type: 'FIXED_RECURRING',
        frequency: 'weekly',
      })
    ).toEqual([payment('2026-11-09T00:00:00.000Z')]);
  });

  it('keeps everything without kept payments, and does not mutate inputs', () => {
    const generated = [payment('2026-11-15T00:00:00.000Z')];
    const copy = JSON.parse(JSON.stringify(generated));
    expect(dedupeGeneratedPayments(generated, [], monthly)).toEqual(generated);
    expect(generated).toEqual(copy);
  });
});

describe('checkChargeRemoval (C4)', () => {
  it('allows a charge whose payments are all PENDING and unlinked', () => {
    expect(
      checkChargeRemoval([
        { status: 'PENDING', transactionId: null },
        { status: 'CANCELLED', transactionId: null },
      ])
    ).toBeNull();
  });

  it('allows a charge without payments', () => {
    expect(checkChargeRemoval([])).toBeNull();
  });

  it('refuses when a payment is PAID, and tells to set an end date', () => {
    const message = checkChargeRemoval([
      { status: 'PENDING', transactionId: null },
      { status: 'PAID', transactionId: 't1' },
    ]);
    expect(message).toMatch(/end date/i);
  });

  it('refuses when a PENDING payment is still linked to a transaction', () => {
    expect(
      checkChargeRemoval([{ status: 'PENDING', transactionId: 't1' }])
    ).not.toBeNull();
  });
});

describe('checkChargeSchedule (C5)', () => {
  const base: ChargeScheduleFields = {
    type: 'FIXED_RECURRING',
    frequency: 'monthly',
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: null,
    installments: null,
    dueDay: 5,
  };

  it('accepts a valid monthly charge', () => {
    expect(checkChargeSchedule(base)).toEqual([]);
  });

  it('requires an end date for TEMPORARY', () => {
    const issues = checkChargeSchedule({ ...base, type: 'TEMPORARY' });
    expect(issues.map((i) => i.path)).toEqual(['endDate']);
  });

  it('requires an installment count for INSTALLMENT', () => {
    const issues = checkChargeSchedule({
      ...base,
      type: 'INSTALLMENT',
      frequency: null,
      dueDay: null,
    });
    expect(issues.map((i) => i.path)).toEqual(['installments']);
  });

  it('requires a frequency for recurring and temporary charges', () => {
    const issues = checkChargeSchedule({
      ...base,
      frequency: null,
      dueDay: null,
    });
    expect(issues.map((i) => i.path)).toEqual(['frequency']);
  });

  it('refuses a due day on a non monthly charge', () => {
    const issues = checkChargeSchedule({ ...base, frequency: 'weekly' });
    expect(issues.map((i) => i.path)).toEqual(['dueDay']);
  });

  it('refuses an end date before the start date, accepts the same day', () => {
    expect(
      checkChargeSchedule({ ...base, endDate: '2025-12-31T00:00:00.000Z' }).map(
        (i) => i.path
      )
    ).toEqual(['endDate']);
    expect(
      checkChargeSchedule({ ...base, endDate: '2026-01-01T00:00:00.000Z' })
    ).toEqual([]);
  });
});

describe('checkPaymentStatusChange (P3)', () => {
  const reconciled = { transactionId: 't1', hasAutoDebit: false };

  it('refuses PENDING on a payment reconciled to a real transaction', () => {
    expect(checkPaymentStatusChange(reconciled, { status: 'PENDING' })).toMatch(
      /unlink/i
    );
  });

  it('refuses any status other than PAID on a reconciled payment', () => {
    expect(
      checkPaymentStatusChange(reconciled, { status: 'CANCELLED' })
    ).not.toBeNull();
  });

  it('allows PAID, no status, and edits of other fields', () => {
    expect(checkPaymentStatusChange(reconciled, { status: 'PAID' })).toBeNull();
    expect(checkPaymentStatusChange(reconciled, {})).toBeNull();
  });

  it('never refuses an auto debit or an unlinked payment', () => {
    expect(
      checkPaymentStatusChange(
        { transactionId: 't2', hasAutoDebit: true },
        { status: 'PENDING' }
      )
    ).toBeNull();
    expect(
      checkPaymentStatusChange(
        { transactionId: null, hasAutoDebit: false },
        { status: 'PENDING' }
      )
    ).toBeNull();
  });
});
