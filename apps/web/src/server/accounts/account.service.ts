import 'server-only';
import { prisma } from '@/server/db';
import { NotFoundError, HttpError } from '@/server/common/http';
import { createWhereTranslator } from '@/server/common/where-translator';
import {
  Account,
  AccountQuery,
  CreateAccountInput,
  UpdateAccountInput,
  checkAccountClose,
  checkAccountEdit,
  checkAccountRemoval,
  type AccountData,
} from '@mbongo/shared';
import { Prisma } from '@prisma/client';
import { parseISO } from 'date-fns';

const accountWhereTranslator = createWhereTranslator<Prisma.AccountWhereInput>({
  name: { ops: ['eq', 'contains', 'startsWith', 'endsWith'] },
  bank: { ops: ['eq', 'contains'] },
  currency: { ops: ['eq', 'in'] },
  accountType: { ops: ['eq', 'in'] },
  memberId: { ops: ['eq', 'in'] },
  status: { ops: ['eq', 'in'] },
  deferredCard: { ops: ['eq'] },
  billingDay: { ops: ['eq', 'gte', 'lte'] },
  linkedAccountId: { ops: ['eq', 'in'] },
});

const DATA_COUNT = {
  transactions: true,
  snapshots: true,
  charges: true,
  incomes: true,
  monthStartBalances: true,
  outgoingTransfers: true,
  incomingTransfers: true,
  settlementCards: true,
} as const;

export class AccountService {
  async findMany(query: AccountQuery): Promise<Account[]> {
    const rows = await prisma.account.findMany({
      where: accountWhereTranslator(query as Record<string, unknown>),
      orderBy: { createdAt: 'desc' },
      take: query.limit,
      cursor: query.cursor ? { id: query.cursor } : undefined,
    });
    return rows.map((row) => this.toAccount(row));
  }

  async findOne(id: string): Promise<Account> {
    const row = await prisma.account.findUnique({ where: { id } });
    if (!row) throw new NotFoundError('Account', id);
    return this.toAccount(row);
  }

  async create(input: CreateAccountInput): Promise<Account> {
    if (input.memberId) {
      const member = await prisma.member.findUnique({
        where: { id: input.memberId },
      });
      if (!member) {
        throw new HttpError(422, {
          message: `Unknown member: ${input.memberId}`,
        });
      }
    }
    // M2 (spec deferred-card) : le compte de règlement est obligatoire pour
    // une carte de crédit, interdit pour tout autre type (400). Un compte
    // à débit différé se règle sur lui-même, sans champ.
    await this.validateLinkedAccount(input.accountType, input.linkedAccountId, {
      required: input.accountType === 'CREDIT_CARD',
    });
    const row = await prisma.account.create({
      data: {
        name: input.name,
        bank: input.bank ?? null,
        currency: input.currency,
        accountType: input.accountType,
        memberId: input.memberId ?? null,
        overdraftLimit: input.overdraftLimit ?? 0,
        deferredCard: input.deferredCard ?? false,
        billingDay: input.billingDay ?? null,
        linkedAccountId:
          input.accountType === 'CREDIT_CARD'
            ? (input.linkedAccountId ?? null)
            : null,
        openingBalance: input.openingBalance ?? 0,
        status: input.status ?? 'ACTIVE',
        closedAt: input.closedAt ? parseISO(input.closedAt) : null,
      },
    });
    return this.toAccount(row);
  }

  async update(id: string, input: UpdateAccountInput): Promise<Account> {
    const existing = await prisma.account.findUnique({
      where: { id },
      include: { _count: { select: DATA_COUNT } },
    });
    if (!existing) throw new NotFoundError('Account', id);
    const refusal = checkAccountEdit(
      {
        id,
        currency: existing.currency,
        accountType: existing.accountType,
        status: existing.status,
      },
      input,
      this.toAccountData(existing._count ?? {})
    );
    if (refusal) throw new HttpError(422, { message: refusal });
    // Même invariant à l'édition : type effectif et linkedAccountId effectifs.
    const effectiveType = input.accountType ?? existing.accountType;
    const effectiveLinked =
      input.linkedAccountId !== undefined
        ? input.linkedAccountId
        : existing.linkedAccountId;
    await this.validateLinkedAccount(effectiveType, effectiveLinked, {
      // À l'édition, le règlement n'est exigé que si le type DEVIENT une
      // carte de crédit : une carte legacy sans lien reste éditable.
      required: input.accountType === 'CREDIT_CARD',
    });
    const row = await prisma.account.update({
      where: { id },
      data: this.toPrisma(input),
    });
    return this.toAccount(row);
  }

  /**
   * Invariants du compte de règlement (M2, spec deferred-card) :
   * - requis pour une carte de crédit (validation 400 sinon) ;
   * - refusé pour tout autre type de compte (400) ;
   * - un linkedAccountId inconnu est rejeté en 422 lisible.
   */
  private async validateLinkedAccount(
    accountType: string,
    linkedAccountId: string | null | undefined,
    options: { required: boolean }
  ): Promise<void> {
    if (accountType !== 'CREDIT_CARD') {
      if (linkedAccountId) {
        throw new HttpError(400, {
          message: 'linkedAccountId is only allowed for CREDIT_CARD accounts',
        });
      }
      return;
    }
    if (!linkedAccountId) {
      if (options.required) {
        throw new HttpError(400, {
          message:
            'A credit card requires a settlement account (linkedAccountId)',
        });
      }
      return;
    }
    const settlement = await prisma.account.findUnique({
      where: { id: linkedAccountId },
    });
    if (!settlement) {
      throw new HttpError(422, {
        message: `Unknown settlement account: ${linkedAccountId}`,
      });
    }
  }

  async close(id: string): Promise<Account> {
    const existing = await prisma.account.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Account', id);
    if (existing.status === 'CLOSED') return this.toAccount(existing);
    const notEnded = [{ endDate: null }, { endDate: { gte: new Date() } }];
    const [
      pendingPayments,
      activeCharges,
      estimatedTransfers,
      activeIncomes,
      activeCards,
    ] = await Promise.all([
      prisma.payment.count({
        where: { status: 'PENDING', charge: { accountId: id } },
      }),
      prisma.charge.count({ where: { accountId: id, OR: notEnded } }),
      prisma.transfer.count({
        where: {
          status: 'ESTIMATED',
          OR: [{ sourceAccountId: id }, { targetAccountId: id }],
        },
      }),
      prisma.income.count({
        where: { accountId: id, active: true, OR: notEnded },
      }),
      prisma.account.count({
        where: { linkedAccountId: id, status: 'ACTIVE' },
      }),
    ]);
    const refusal = checkAccountClose({
      pendingPayments,
      activeCharges,
      estimatedTransfers,
      activeIncomes,
      activeCards,
    });
    if (refusal) throw new HttpError(409, { message: refusal });
    const row = await prisma.account.update({
      where: { id },
      data: { status: 'CLOSED', closedAt: new Date() },
    });
    return this.toAccount(row);
  }

  async remove(id: string): Promise<void> {
    const existing = await prisma.account.findUnique({
      where: { id },
      include: { _count: { select: DATA_COUNT } },
    });
    if (!existing) throw new NotFoundError('Account', id);
    const refusal = checkAccountRemoval(
      this.toAccountData(existing._count ?? {})
    );
    if (refusal) throw new HttpError(409, { message: refusal });
    await prisma.account.delete({ where: { id } });
  }

  private toAccountData(count: Partial<Record<string, number>>): AccountData {
    return {
      transactions: count.transactions ?? 0,
      snapshots: count.snapshots ?? 0,
      transfers:
        (count.outgoingTransfers ?? 0) + (count.incomingTransfers ?? 0),
      charges: count.charges ?? 0,
      incomes: count.incomes ?? 0,
      cards: count.settlementCards ?? 0,
      monthStartBalances: count.monthStartBalances ?? 0,
    };
  }

  private toPrisma(
    input: UpdateAccountInput
  ): Prisma.AccountUncheckedUpdateInput {
    const data: Prisma.AccountUncheckedUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.bank !== undefined) data.bank = input.bank;
    if (input.currency !== undefined) data.currency = input.currency;
    if (input.accountType !== undefined) data.accountType = input.accountType;
    if (input.memberId !== undefined) data.memberId = input.memberId;
    if (input.overdraftLimit !== undefined)
      data.overdraftLimit = input.overdraftLimit;
    if (input.deferredCard !== undefined)
      data.deferredCard = input.deferredCard;
    if (input.billingDay !== undefined) data.billingDay = input.billingDay;
    if (input.linkedAccountId !== undefined)
      data.linkedAccountId = input.linkedAccountId;
    if (input.openingBalance !== undefined)
      data.openingBalance = input.openingBalance;
    return data;
  }

  private toAccount(row: Prisma.AccountGetPayload<object>): Account {
    return {
      ...row,
      currency: row.currency as Account['currency'],
      accountType: row.accountType as Account['accountType'],
      status: row.status as Account['status'],
      closedAt: row.closedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}

const globalForAccountService = globalThis as {
  accountService?: AccountService;
};
export const accountService =
  globalForAccountService.accountService ?? new AccountService();

if (process.env.NODE_ENV !== 'production') {
  globalForAccountService.accountService = accountService;
}
