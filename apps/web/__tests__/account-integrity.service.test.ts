/**
 * Account integrity — service wiring (change C of the 2026-11-29 audit).
 *
 * A1: close refused while live items depend on the account (409); a closed
 * account takes no new charge, transaction, income or auto debit (422).
 * A2: update freezes currency/type with history, refuses self-settlement and
 * never writes status/closedAt. A3: delete refused when any record points at
 * the account (409).
 *
 * @module Tests/Accounts/AccountIntegrityService
 * @jest-environment node
 */
import { AccountService } from '@/server/accounts/account.service';
import { ChargeService } from '@/server/charges/charge.service';
import { TransactionService } from '@/server/transactions/transaction.service';
import { IncomeService } from '@/server/incomes/income.service';
import { PaymentService } from '@/server/payments/payment.service';

jest.mock('@/server/db', () => ({
  prisma: {
    account: {
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    payment: { count: jest.fn(), findUnique: jest.fn() },
    charge: {
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    transfer: { count: jest.fn() },
    income: {
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    transaction: { create: jest.fn() },
    $transaction: jest.fn(),
  },
}));

import { prisma } from '@/server/db';

const accountFindUnique = prisma.account.findUnique as jest.Mock;
const accountUpdate = prisma.account.update as jest.Mock;
const accountDelete = prisma.account.delete as jest.Mock;
const accountCount = prisma.account.count as jest.Mock;
const paymentCount = prisma.payment.count as jest.Mock;
const paymentFindUnique = prisma.payment.findUnique as jest.Mock;
const chargeCount = prisma.charge.count as jest.Mock;
const chargeFindUnique = prisma.charge.findUnique as jest.Mock;
const chargeCreate = prisma.charge.create as jest.Mock;
const chargeUpdate = prisma.charge.update as jest.Mock;
const transferCount = prisma.transfer.count as jest.Mock;
const incomeCount = prisma.income.count as jest.Mock;
const incomeFindUnique = prisma.income.findUnique as jest.Mock;
const incomeCreate = prisma.income.create as jest.Mock;
const txCreate = prisma.transaction.create as jest.Mock;
const dbTransaction = prisma.$transaction as jest.Mock;

const NOW = new Date('2026-11-01T00:00:00.000Z');

const NO_COUNTS = {
  transactions: 0,
  snapshots: 0,
  outgoingTransfers: 0,
  incomingTransfers: 0,
  charges: 0,
  incomes: 0,
  settlementCards: 0,
  monthStartBalances: 0,
};

function accountRow(
  over: Record<string, unknown> = {},
  counts: Partial<typeof NO_COUNTS> = {}
): Record<string, unknown> {
  return {
    id: 'acc-1',
    name: 'UBS',
    bank: null,
    currency: 'CHF',
    accountType: 'CURRENT',
    memberId: null,
    overdraftLimit: 0,
    deferredCard: false,
    billingDay: null,
    linkedAccountId: null,
    openingBalance: 0,
    status: 'ACTIVE',
    closedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    _count: { ...NO_COUNTS, ...counts },
    ...over,
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  for (const count of [
    paymentCount,
    chargeCount,
    transferCount,
    incomeCount,
    accountCount,
  ]) {
    count.mockResolvedValue(0);
  }
  accountUpdate.mockResolvedValue(accountRow({ status: 'CLOSED' }));
});

describe('AccountService.close (A1)', () => {
  const service = new AccountService();

  it.each([
    ['a pending payment', paymentCount],
    ['an active charge', chargeCount],
    ['an estimated transfer', transferCount],
    ['an active income source', incomeCount],
    ['an active settlement card', accountCount],
  ])('refuses with 409 while there is %s', async (_label, counter) => {
    accountFindUnique.mockResolvedValue(accountRow());
    counter.mockResolvedValue(1);

    await expect(service.close('acc-1')).rejects.toMatchObject({ status: 409 });
    expect(accountUpdate).not.toHaveBeenCalled();
  });

  it('closes an account nothing live depends on', async () => {
    accountFindUnique.mockResolvedValue(accountRow());

    await service.close('acc-1');

    expect(accountUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'acc-1' },
        data: expect.objectContaining({ status: 'CLOSED' }),
      })
    );
  });

  it('leaves an already closed account untouched (closedAt kept)', async () => {
    accountFindUnique.mockResolvedValue(
      accountRow({ status: 'CLOSED', closedAt: NOW })
    );

    const account = await service.close('acc-1');

    expect(account.status).toBe('CLOSED');
    expect(accountUpdate).not.toHaveBeenCalled();
  });
});

describe('AccountService.update (A2)', () => {
  const service = new AccountService();

  it('refuses a currency change once the account has transactions (422)', async () => {
    accountFindUnique.mockResolvedValue(accountRow({}, { transactions: 2 }));

    await expect(
      service.update('acc-1', { currency: 'EUR' })
    ).rejects.toMatchObject({ status: 422 });
    expect(accountUpdate).not.toHaveBeenCalled();
  });

  it('counts incoming and outgoing transfers as history', async () => {
    accountFindUnique.mockResolvedValue(
      accountRow({}, { incomingTransfers: 1 })
    );

    await expect(
      service.update('acc-1', { accountType: 'SAVINGS' })
    ).rejects.toMatchObject({ status: 422 });
  });

  it('refuses a card settling on itself (422)', async () => {
    accountFindUnique.mockResolvedValue(
      accountRow({ accountType: 'CREDIT_CARD', linkedAccountId: 'acc-2' })
    );

    await expect(
      service.update('acc-1', { linkedAccountId: 'acc-1' })
    ).rejects.toMatchObject({ status: 422 });
    expect(accountUpdate).not.toHaveBeenCalled();
  });

  it('refuses reopening or closing through update (422)', async () => {
    accountFindUnique.mockResolvedValue(accountRow({ status: 'CLOSED' }));

    await expect(
      service.update('acc-1', { status: 'ACTIVE' })
    ).rejects.toMatchObject({ status: 422 });
    expect(accountUpdate).not.toHaveBeenCalled();
  });

  it('never writes status or closedAt, even when sent unchanged', async () => {
    accountFindUnique.mockResolvedValue(accountRow());
    accountUpdate.mockResolvedValue(accountRow({ name: 'Renommé' }));

    await service.update('acc-1', {
      name: 'Renommé',
      status: 'ACTIVE',
      closedAt: null,
    });

    const data = accountUpdate.mock.calls[0][0].data as Record<string, unknown>;
    expect(data.name).toBe('Renommé');
    expect(data).not.toHaveProperty('status');
    expect(data).not.toHaveProperty('closedAt');
  });
});

describe('AccountService.remove (A3)', () => {
  const service = new AccountService();

  it.each([
    ['an incoming transfer', { incomingTransfers: 1 }],
    ['an outgoing transfer', { outgoingTransfers: 1 }],
    ['an income source', { incomes: 1 }],
    ['a settlement card', { settlementCards: 1 }],
    ['a month start balance', { monthStartBalances: 1 }],
    ['a transaction', { transactions: 1 }],
    ['a snapshot', { snapshots: 1 }],
    ['a charge', { charges: 1 }],
  ])('refuses with 409 when the account has %s', async (_label, counts) => {
    accountFindUnique.mockResolvedValue(accountRow({}, counts));

    await expect(service.remove('acc-1')).rejects.toMatchObject({
      status: 409,
    });
    expect(accountDelete).not.toHaveBeenCalled();
  });

  it('deletes an account nothing points at', async () => {
    accountFindUnique.mockResolvedValue(accountRow());

    await service.remove('acc-1');

    expect(accountDelete).toHaveBeenCalledWith({ where: { id: 'acc-1' } });
  });
});

describe('closed account takes nothing new (A1)', () => {
  const closed = accountRow({ id: 'acc-closed', status: 'CLOSED' });

  it('ChargeService.create refuses a closed account (422)', async () => {
    accountFindUnique.mockResolvedValue(closed);

    await expect(
      new ChargeService().create({ accountId: 'acc-closed' } as never)
    ).rejects.toMatchObject({ status: 422 });
    expect(chargeCreate).not.toHaveBeenCalled();
  });

  it('ChargeService.update refuses moving a charge to a closed account (422)', async () => {
    chargeFindUnique.mockResolvedValue({ id: 'ch-1', accountId: 'acc-1' });
    accountFindUnique.mockResolvedValue(closed);

    await expect(
      new ChargeService().update('ch-1', { accountId: 'acc-closed' })
    ).rejects.toMatchObject({ status: 422 });
    expect(chargeUpdate).not.toHaveBeenCalled();
  });

  it('TransactionService.create refuses a closed account (422)', async () => {
    accountFindUnique.mockResolvedValue(closed);

    await expect(
      new TransactionService().create({
        accountId: 'acc-closed',
        date: '2026-11-02',
        amount: -10,
      } as never)
    ).rejects.toMatchObject({ status: 422 });
    expect(txCreate).not.toHaveBeenCalled();
  });

  it('IncomeService.create refuses a closed account (422)', async () => {
    accountFindUnique.mockResolvedValue(closed);

    await expect(
      new IncomeService().create({ accountId: 'acc-closed' } as never)
    ).rejects.toMatchObject({ status: 422 });
    expect(incomeCreate).not.toHaveBeenCalled();
  });

  it('IncomeService.update refuses moving a source to a closed account (422)', async () => {
    incomeFindUnique.mockResolvedValue({ id: 'in-1', accountId: 'acc-1' });
    accountFindUnique.mockResolvedValue(closed);

    await expect(
      new IncomeService().update('in-1', { accountId: 'acc-closed' })
    ).rejects.toMatchObject({ status: 422 });
  });

  it('PaymentService refuses to book the auto debit on a closed account (422)', async () => {
    paymentFindUnique.mockResolvedValue({
      id: 'pay-1',
      chargeId: 'ch-1',
      status: 'PENDING',
      amount: 50,
      currency: 'CHF',
      dueDate: NOW,
      paidAt: null,
      transactionId: null,
      transaction: null,
    });
    chargeFindUnique.mockResolvedValue({
      id: 'ch-1',
      account: closed,
    });

    await expect(
      new PaymentService().update('pay-1', { status: 'PAID' })
    ).rejects.toMatchObject({ status: 422 });
    expect(dbTransaction).not.toHaveBeenCalled();
  });
});
