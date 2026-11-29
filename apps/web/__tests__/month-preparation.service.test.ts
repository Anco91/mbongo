/**
 * Change D (audit 2026-11-29) — preparing a month, server side (locked).
 * B4: the service refuses a month outside the window (422); the controller no
 * longer swallows an invalid body (400).
 * @jest-environment node
 */
import { MonthlyBudgetService } from '@/server/monthly-budgets/monthly-budget.service';
import { MonthlyBudgetsController } from '@/server/monthly-budgets/monthly-budgets.controller';

jest.mock('@/server/db', () => ({
  prisma: {
    monthlyBudget: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  },
}));

import { prisma } from '@/server/db';

const mockedUpsert = prisma.monthlyBudget.upsert as jest.Mock;
const NOW = new Date('2026-11-29T12:00:00.000Z');
const ROW = {
  id: 'b1',
  month: '2026-12',
  preparedAt: NOW,
  createdAt: NOW,
  updatedAt: NOW,
};

const service = new MonthlyBudgetService();

beforeEach(() => {
  jest.clearAllMocks();
  mockedUpsert.mockResolvedValue(ROW);
});

describe('MonthlyBudgetService.prepare (B4)', () => {
  it('prepares the next month', async () => {
    const budget = await service.prepare('2026-12', NOW);
    expect(budget.month).toBe('2026-12');
    expect(mockedUpsert).toHaveBeenCalledTimes(1);
  });

  it('prepares at the far bound of the window', async () => {
    await service.prepare('2027-11', NOW);
    expect(mockedUpsert).toHaveBeenCalledTimes(1);
  });

  it('refuses a month past the window with 422 and writes nothing', async () => {
    await expect(service.prepare('2027-12', NOW)).rejects.toMatchObject({
      status: 422,
      details: {
        message:
          'Month 2027-12 cannot be prepared: allowed from 2025-11 to 2027-11',
      },
    });
    expect(mockedUpsert).not.toHaveBeenCalled();
  });

  it('refuses an absurd month with 422', async () => {
    await expect(service.prepare('9999-12', NOW)).rejects.toMatchObject({
      status: 422,
    });
    expect(mockedUpsert).not.toHaveBeenCalled();
  });
});

describe('MonthlyBudgetsController.prepare (B4)', () => {
  const stub = {
    prepare: jest.fn().mockResolvedValue({
      month: '2026-12',
      preparedAt: NOW.toISOString(),
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    }),
  } as unknown as MonthlyBudgetService;
  const controller = new MonthlyBudgetsController(stub);

  const put = (body: string): Request =>
    new Request('http://localhost/api/monthly-budgets/2026-12', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body,
    });

  it('accepts the empty object the client sends', async () => {
    const res = await controller.prepare('2026-12', put('{}'));
    expect(res.status).toBe(200);
  });

  it('answers 400 to a malformed body instead of ignoring it', async () => {
    const res = await controller.prepare('2026-12', put('{not json'));
    expect(res.status).toBe(400);
  });

  it('answers 400 to a body that is not an object', async () => {
    const res = await controller.prepare('2026-12', put('[1, 2]'));
    expect(res.status).toBe(400);
  });

  it('answers 400 to a malformed month key', async () => {
    const res = await controller.prepare('2026-13', put('{}'));
    expect(res.status).toBe(400);
  });
});
