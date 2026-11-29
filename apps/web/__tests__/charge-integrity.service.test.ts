/**
 * Locked tests for change `charge-payment-integrity` (service wiring):
 * C2 edit never duplicates a kept payment, C4 delete guard, C5 merged
 * schedule check, P3 status change of a reconciled payment.
 *
 * @module Tests/Charges/ChargeIntegrityService
 * @jest-environment node
 */
import { ChargeService } from '@/server/charges/charge.service';
import { PaymentService } from '@/server/payments/payment.service';
import { HttpError } from '@/server/common/http';

const tx = {
  charge: { update: jest.fn(), delete: jest.fn() },
  payment: {
    deleteMany: jest.fn(),
    findMany: jest.fn(),
    createMany: jest.fn(),
  },
  transaction: { deleteMany: jest.fn() },
};

jest.mock('@/server/db', () => ({
  prisma: {
    $transaction: jest.fn(),
    account: { findUnique: jest.fn() },
    charge: { findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
    payment: { findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn() },
  },
}));

import { prisma } from '@/server/db';

const db = prisma as unknown as {
  $transaction: jest.Mock;
  charge: { findUnique: jest.Mock };
  payment: { findUnique: jest.Mock; findMany: jest.Mock; update: jest.Mock };
};

const chargeRow = (overrides: Record<string, unknown> = {}) => ({
  id: 'c1',
  label: 'Loyer',
  type: 'FIXED_RECURRING',
  amount: 100,
  currency: 'CHF',
  accountId: 'a1',
  category: 'Logement',
  subcategory: null,
  startDate: new Date('2026-01-05T00:00:00.000Z'),
  endDate: null,
  frequency: 'monthly',
  installments: null,
  dueDay: 5,
  provisioned: false,
  memberId: null,
  shared: false,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers().setSystemTime(new Date('2026-11-20T10:00:00.000Z'));
  db.$transaction.mockImplementation(async (fn: (t: typeof tx) => unknown) =>
    fn(tx)
  );
  tx.charge.update.mockImplementation(
    async ({ data }: { data: Record<string, unknown> }) => chargeRow(data)
  );
});

afterEach(() => jest.useRealTimers());

describe('ChargeService.update — no duplicate of a kept payment (C2)', () => {
  it('does not regenerate the month of a PAID payment after an amount edit', async () => {
    db.charge.findUnique.mockResolvedValue(chargeRow());
    tx.payment.findMany.mockResolvedValue([
      { dueDate: new Date('2026-11-05T00:00:00.000Z') },
    ]);
    await new ChargeService().update('c1', { amount: 120 });
    const created = tx.payment.createMany.mock.calls[0][0].data as Array<{
      dueDate: Date;
    }>;
    const months = created.map((p) => p.dueDate.toISOString().slice(0, 7));
    expect(months.length).toBeGreaterThan(0);
    expect(months).not.toContain('2026-11');
  });
});

describe('ChargeService.update — merged schedule check (C5)', () => {
  it('refuses 422 when the patch empties the end date of a TEMPORARY charge', async () => {
    db.charge.findUnique.mockResolvedValue(
      chargeRow({
        type: 'TEMPORARY',
        endDate: new Date('2027-01-05T00:00:00.000Z'),
      })
    );
    await expect(
      new ChargeService().update('c1', { endDate: null })
    ).rejects.toMatchObject({ status: 422 });
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});

describe('ChargeService.remove (C4)', () => {
  it('refuses 409 when a payment is PAID and deletes nothing', async () => {
    db.charge.findUnique.mockResolvedValue(chargeRow());
    db.payment.findMany.mockResolvedValue([
      {
        status: 'PAID',
        transactionId: 't1',
        transaction: { id: 't1', note: null },
      },
    ]);
    const error: unknown = await new ChargeService()
      .remove('c1')
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(409);
    expect(tx.charge.delete).not.toHaveBeenCalled();
  });

  it('deletes the charge in one transaction when nothing is paid', async () => {
    db.charge.findUnique.mockResolvedValue(chargeRow());
    db.payment.findMany.mockResolvedValue([
      { status: 'PENDING', transactionId: null, transaction: null },
    ]);
    await new ChargeService().remove('c1');
    expect(tx.charge.delete).toHaveBeenCalledWith({ where: { id: 'c1' } });
  });
});

describe('PaymentService.update — reconciled payment (P3)', () => {
  it('refuses 422 PENDING on a payment linked to a real transaction', async () => {
    db.payment.findUnique.mockResolvedValue({
      id: 'p1',
      chargeId: 'c1',
      status: 'PAID',
      transactionId: 't1',
      transaction: { id: 't1', note: 'salaire' },
    });
    await expect(
      new PaymentService().update('p1', { status: 'PENDING' })
    ).rejects.toMatchObject({ status: 422 });
    expect(db.payment.update).not.toHaveBeenCalled();
  });
});
