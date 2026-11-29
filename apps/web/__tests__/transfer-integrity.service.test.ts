/**
 * Transfer integrity — service wiring (change B of the 2026-11-29 audit).
 *
 * T4: closing an ESTIMATED transfer is refused (409). T6: phase 2 claims the
 * ESTIMATED status inside the DB transaction (a concurrent submit gets 409,
 * no second TARGET leg) and refuses a closed target account (422). T5: the
 * transaction API refuses a hand-made transfer link and any account/amount
 * change on a transfer leg (422).
 *
 * @module Tests/Transfers/TransferIntegrityService
 * @jest-environment node
 */
import { TransferService } from '@/server/transfers/transfer.service';
import { TransactionService } from '@/server/transactions/transaction.service';

jest.mock('@/server/db', () => ({
  prisma: {
    account: { findUnique: jest.fn() },
    transfer: {
      findUnique: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    transaction: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

import { prisma } from '@/server/db';

const transferFindUnique = prisma.transfer.findUnique as jest.Mock;
const transferFindUniqueOrThrow = prisma.transfer
  .findUniqueOrThrow as jest.Mock;
const transferUpdate = prisma.transfer.update as jest.Mock;
const transferUpdateMany = prisma.transfer.updateMany as jest.Mock;
const accountFindUnique = prisma.account.findUnique as jest.Mock;
const txCreate = prisma.transaction.create as jest.Mock;
const txFindUnique = prisma.transaction.findUnique as jest.Mock;
const txUpdate = prisma.transaction.update as jest.Mock;
const dbTransaction = prisma.$transaction as jest.Mock;

function transferRow(status: string): Record<string, unknown> {
  return {
    id: 'tr-1',
    sourceAccountId: 'acc-chf',
    targetAccountId: 'acc-eur',
    externalLabel: null,
    amountSent: 1000,
    rateEstimated: 0.92,
    rateDate: new Date('2026-11-01T00:00:00.000Z'),
    amountReceived: status === 'ESTIMATED' ? null : 920,
    rateEffective: null,
    fees: null,
    memo: null,
    status,
    sentAt: new Date('2026-11-01T00:00:00.000Z'),
    receivedAt: null,
    createdAt: new Date('2026-11-01T00:00:00.000Z'),
    updatedAt: new Date('2026-11-01T00:00:00.000Z'),
  };
}

const completion = {
  amountReceived: 920,
  receivedAt: '2026-11-05T00:00:00.000Z',
};

beforeEach(() => {
  jest.resetAllMocks();
  dbTransaction.mockImplementation(
    async (callback: (tx: typeof prisma) => Promise<unknown>) =>
      callback(prisma)
  );
});

describe('TransferService.close (T4)', () => {
  const service = new TransferService();

  it('refuses an ESTIMATED transfer with 409 and writes nothing', async () => {
    transferFindUnique.mockResolvedValue(transferRow('ESTIMATED'));

    await expect(service.close('tr-1')).rejects.toMatchObject({ status: 409 });
    expect(transferUpdate).not.toHaveBeenCalled();
  });

  it('still closes a COMPLETED transfer', async () => {
    transferFindUnique.mockResolvedValue(transferRow('COMPLETED'));
    transferUpdate.mockResolvedValue(transferRow('CLOSED'));

    const result = await service.close('tr-1');

    expect(transferUpdate).toHaveBeenCalledWith({
      where: { id: 'tr-1' },
      data: { status: 'CLOSED' },
    });
    expect(result.status).toBe('CLOSED');
  });

  it('returns an already CLOSED transfer without writing', async () => {
    transferFindUnique.mockResolvedValue(transferRow('CLOSED'));

    const result = await service.close('tr-1');

    expect(result.status).toBe('CLOSED');
    expect(transferUpdate).not.toHaveBeenCalled();
  });
});

describe('TransferService.update (T6)', () => {
  const service = new TransferService();

  it('claims the ESTIMATED status inside the DB transaction', async () => {
    transferFindUnique.mockResolvedValue(transferRow('ESTIMATED'));
    accountFindUnique.mockResolvedValue({ id: 'acc-eur', status: 'ACTIVE' });
    transferUpdateMany.mockResolvedValue({ count: 1 });
    transferFindUniqueOrThrow.mockResolvedValue(transferRow('COMPLETED'));

    const result = await service.update('tr-1', completion);

    expect(transferUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'tr-1', status: 'ESTIMATED' },
        data: expect.objectContaining({
          status: 'COMPLETED',
          amountReceived: 920,
        }),
      })
    );
    expect(txCreate).toHaveBeenCalledTimes(1);
    expect(txCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        accountId: 'acc-eur',
        amount: 920,
        transferId: 'tr-1',
        transferRole: 'TARGET',
      }),
    });
    expect(result.status).toBe('COMPLETED');
  });

  it('answers 409 and creates no TARGET leg when a concurrent submit won', async () => {
    transferFindUnique.mockResolvedValue(transferRow('ESTIMATED'));
    accountFindUnique.mockResolvedValue({ id: 'acc-eur', status: 'ACTIVE' });
    transferUpdateMany.mockResolvedValue({ count: 0 });

    await expect(service.update('tr-1', completion)).rejects.toMatchObject({
      status: 409,
    });
    expect(txCreate).not.toHaveBeenCalled();
  });

  it('refuses a closed target account with 422 and writes nothing', async () => {
    transferFindUnique.mockResolvedValue(transferRow('ESTIMATED'));
    accountFindUnique.mockResolvedValue({ id: 'acc-eur', status: 'CLOSED' });

    await expect(service.update('tr-1', completion)).rejects.toMatchObject({
      status: 422,
    });
    expect(transferUpdateMany).not.toHaveBeenCalled();
    expect(txCreate).not.toHaveBeenCalled();
  });
});

describe('TransactionService (T5)', () => {
  const service = new TransactionService();
  const leg = {
    id: 'tx-1',
    accountId: 'acc-chf',
    date: new Date('2026-11-01T00:00:00.000Z'),
    amount: -1000,
    category: null,
    note: null,
    transferId: 'tr-1',
    transferRole: 'SOURCE',
    incomeId: null,
    budgetMonth: null,
    createdAt: new Date('2026-11-01T00:00:00.000Z'),
    updatedAt: new Date('2026-11-01T00:00:00.000Z'),
  };

  it('refuses a transferId on create with 422 and writes nothing', async () => {
    await expect(
      service.create({
        accountId: 'acc-chf',
        date: '2026-11-02T00:00:00.000Z',
        amount: -10,
        category: null,
        note: null,
        transferId: 'tr-1',
        transferRole: 'TARGET',
      })
    ).rejects.toMatchObject({ status: 422 });
    expect(txCreate).not.toHaveBeenCalled();
  });

  it('refuses to move the amount of a transfer leg (422)', async () => {
    txFindUnique.mockResolvedValue(leg);

    await expect(
      service.update('tx-1', { amount: -900 })
    ).rejects.toMatchObject({ status: 422 });
    expect(txUpdate).not.toHaveBeenCalled();
  });

  it('refuses to move a transfer leg to another account (422)', async () => {
    txFindUnique.mockResolvedValue(leg);

    await expect(
      service.update('tx-1', { accountId: 'acc-eur' })
    ).rejects.toMatchObject({ status: 422 });
    expect(txUpdate).not.toHaveBeenCalled();
  });

  it('refuses to detach a leg from its transfer (422)', async () => {
    txFindUnique.mockResolvedValue(leg);

    await expect(
      service.update('tx-1', { transferId: null, transferRole: null })
    ).rejects.toMatchObject({ status: 422 });
    expect(txUpdate).not.toHaveBeenCalled();
  });

  it('still lets a leg get a note', async () => {
    txFindUnique.mockResolvedValue(leg);
    txUpdate.mockResolvedValue({ ...leg, note: 'frais' });

    const result = await service.update('tx-1', { note: 'frais' });

    expect(txUpdate).toHaveBeenCalledTimes(1);
    expect(result.note).toBe('frais');
  });
});
