/**
 * Fixture of change `wealth-card-month-truth`: a fictional household
 * preparing December 2026, every account anchored on a saved start balance.
 * Pure data, in `stubs/` so Jest does not run it as a suite.
 *
 * Today is 2026-12-09. Rate: 1 CHF = 1.07 EUR (`counterValue(chf, 1.07)`).
 *
 * Expected end of December (native currency):
 * - d-cur: -2578 + 4972.38 (transfer in) - 1404 (transfer out)
 *          - 1548.90 (December payments 900 + 600 + 48.90) = -558.52
 * - d-joint: 1330 + 1404 - 1324.29 = 1409.71
 * - d-chf: 0 + 5200 (salary confirmed) - 5080 (transfer out) = 120 CHF
 * - d-sav 2588, d-sav-chf 1000 CHF (no flow)
 * Remaining to live: 1409.71 - 558.52 + 128.40 = 979.59 EUR.
 * Savings: 2588 + 1070 = 3658 EUR.
 * Overdue (November, PENDING, on anchored d-cur): 34.36 + 711 = 745.36 EUR;
 * the provisioned November payment is not counted.
 */
import type {
  Account,
  Charge,
  Income,
  Payment,
  Transaction,
} from '@mbongo/shared';

export const TODAY = new Date('2026-12-09T12:00:00.000Z');
export const RATE = 1.07;
export const MONTH = '2026-12';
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

export const ACCOUNTS: Account[] = [
  account({ id: 'd-joint', name: 'Compte joint', accountType: 'JOINT' }),
  account({ id: 'd-cur', name: 'Compte courant', overdraftLimit: 3000 }),
  account({ id: 'd-chf', name: 'Compte CHF', currency: 'CHF' }),
  account({
    id: 'd-sav',
    name: 'Épargne',
    accountType: 'SAVINGS',
    openingBalance: 2588,
  }),
  account({
    id: 'd-sav-chf',
    name: 'Épargne CHF',
    accountType: 'SAVINGS',
    currency: 'CHF',
    openingBalance: 1000,
  }),
];

/** Saved December start balances (spec 43). */
export const START_OVERRIDES: Record<string, number> = {
  'd-joint': 1330,
  'd-cur': -2578,
  'd-chf': 0,
  'd-sav': 2588,
  'd-sav-chf': 1000,
};

function charge(
  over: Partial<Charge> & Pick<Charge, 'id' | 'label' | 'amount'>
): Charge {
  return {
    type: 'FIXED_RECURRING',
    currency: 'EUR',
    accountId: 'd-cur',
    category: 'Divers',
    subcategory: null,
    startDate: '2026-01-01T12:00:00.000Z',
    endDate: null,
    frequency: 'monthly',
    installments: null,
    dueDay: null,
    provisioned: false,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...over,
  };
}

export const CHARGES: Charge[] = [
  charge({ id: 'c-housing', label: 'Logement', amount: 900 }),
  charge({ id: 'c-loan', label: 'Prêt', amount: 600 }),
  charge({ id: 'c-insurance', label: 'Assurance', amount: 48.9 }),
  charge({
    id: 'c-joint',
    label: 'Charges communes',
    amount: 1324.29,
    accountId: 'd-joint',
  }),
  charge({ id: 'c-cover', label: 'Prévoyance', amount: 34.36 }),
  charge({ id: 'c-tax', label: 'Impôt', amount: 711, frequency: 'yearly' }),
  charge({
    id: 'c-prov',
    label: 'Provision annuelle',
    amount: 200,
    type: 'UPCOMING',
    frequency: 'yearly',
    provisioned: true,
  }),
  charge({
    id: 'c-chf-on-eur',
    label: 'Assurance CHF',
    amount: 10,
    currency: 'CHF',
  }),
  charge({
    id: 'c-chf',
    label: 'Abonnement CHF',
    amount: 50,
    currency: 'CHF',
    accountId: 'd-chf',
  }),
  charge({
    id: 'c-eur-on-chf',
    label: 'Abonnement EUR',
    amount: 107,
    accountId: 'd-chf',
  }),
];

function payment(
  over: Partial<Payment> &
    Pick<Payment, 'id' | 'chargeId' | 'dueDate' | 'amount'>
): Payment {
  return {
    currency: 'EUR',
    status: 'PENDING',
    paidAt: null,
    transactionId: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...over,
  };
}

const at = (day: string): string => `${day}T12:00:00.000Z`;

/** December PENDING payments: 1548.90 on d-cur, 1324.29 on d-joint. */
export const DECEMBER_PAYMENTS: Payment[] = [
  payment({
    id: 'p-joint-dec',
    chargeId: 'c-joint',
    amount: 1324.29,
    dueDate: at('2026-12-03'),
  }),
  payment({
    id: 'p-housing-dec',
    chargeId: 'c-housing',
    amount: 900,
    dueDate: at('2026-12-05'),
  }),
  payment({
    id: 'p-loan-dec',
    chargeId: 'c-loan',
    amount: 600,
    dueDate: at('2026-12-10'),
  }),
  payment({
    id: 'p-insurance-dec',
    chargeId: 'c-insurance',
    amount: 48.9,
    dueDate: at('2026-12-15'),
  }),
];

/** November payments still PENDING (paid at the bank, never ticked). */
export const P_TAX_NOV = payment({
  id: 'p-tax-nov',
  chargeId: 'c-tax',
  amount: 711,
  dueDate: at('2026-11-26'),
});
export const P_COVER_NOV = payment({
  id: 'p-cover-nov',
  chargeId: 'c-cover',
  amount: 34.36,
  dueDate: at('2026-11-05'),
});
export const P_PROV_NOV = payment({
  id: 'p-prov-nov',
  chargeId: 'c-prov',
  amount: 200,
  dueDate: at('2026-11-20'),
});
export const NOVEMBER_PENDING: Payment[] = [P_TAX_NOV, P_COVER_NOV, P_PROV_NOV];

/** 50 CHF of November still PENDING on the CHF account. */
export const P_CHF_NOV = payment({
  id: 'p-chf-nov',
  chargeId: 'c-chf',
  amount: 50,
  currency: 'CHF',
  dueDate: at('2026-11-12'),
});
/** December payment in CHF on the EUR account (D5). */
export const P_CHF_ON_EUR_DEC = payment({
  id: 'p-chf-on-eur-dec',
  chargeId: 'c-chf-on-eur',
  amount: 10,
  currency: 'CHF',
  dueDate: at('2026-12-12'),
});
/** December payment in EUR on the CHF account (D5). */
export const P_EUR_ON_CHF_DEC = payment({
  id: 'p-eur-on-chf-dec',
  chargeId: 'c-eur-on-chf',
  amount: 107,
  dueDate: at('2026-12-12'),
});

export const PAYMENTS: Payment[] = [...DECEMBER_PAYMENTS, ...NOVEMBER_PENDING];

export const SALARY: Income = {
  id: 'inc-salary',
  label: 'Salaire',
  amount: 6600,
  currency: 'CHF',
  accountId: 'd-chf',
  memberId: null,
  frequency: 'monthly',
  startDate: '2026-01-01T12:00:00.000Z',
  endDate: null,
  active: true,
  createdAt: STAMP,
  updatedAt: STAMP,
};
export const INCOMES: Income[] = [SALARY];

function transaction(
  over: Partial<Transaction> &
    Pick<Transaction, 'id' | 'accountId' | 'amount' | 'date'>
): Transaction {
  return {
    category: null,
    note: null,
    transferId: null,
    transferRole: null,
    incomeId: null,
    budgetMonth: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...over,
  };
}

export const TRANSACTIONS: Transaction[] = [
  transaction({
    id: 't-out-joint',
    accountId: 'd-cur',
    amount: -1404,
    date: at('2026-12-02'),
    transferId: 'tr-joint',
    transferRole: 'SOURCE',
  }),
  transaction({
    id: 't-in-joint',
    accountId: 'd-joint',
    amount: 1404,
    date: at('2026-12-02'),
    transferId: 'tr-joint',
    transferRole: 'TARGET',
  }),
  transaction({
    id: 't-salary-dec',
    accountId: 'd-chf',
    amount: 5200,
    date: at('2026-12-05'),
    incomeId: 'inc-salary',
    budgetMonth: '2026-12',
  }),
  transaction({
    id: 't-out-chf',
    accountId: 'd-chf',
    amount: -5080,
    date: at('2026-12-08'),
    transferId: 'tr-salary',
    transferRole: 'SOURCE',
  }),
  transaction({
    id: 't-in-cur',
    accountId: 'd-cur',
    amount: 4972.38,
    date: at('2026-12-08'),
    transferId: 'tr-salary',
    transferRole: 'TARGET',
  }),
];
