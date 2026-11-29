/**
 * Transfer integrity rules — pure functions (change B of the 2026-11-29 audit).
 *
 * T4: only a received transfer is closed. T5: no hand-made transfer link, a
 * leg keeps its account and amount. T6: a closed account cannot receive.
 *
 * @module Tests/Transfers/TransferIntegrity
 */
import {
  checkTransferClose,
  checkTransferReception,
  checkTransactionLinkEdit,
  type TransactionLinkRef,
} from '@mbongo/shared';

describe('checkTransferClose (T4)', () => {
  it('refuses an ESTIMATED transfer: the sent leg has no matching credit', () => {
    const reason = checkTransferClose({ status: 'ESTIMATED' });
    expect(reason).toEqual(expect.stringMatching(/complete|receiv/i));
  });

  it.each(['COMPLETED', 'CLOSED'] as const)(
    'allows a %s transfer',
    (status) => {
      expect(checkTransferClose({ status })).toBeNull();
    }
  );
});

describe('checkTransferReception (T6)', () => {
  it('refuses a closed target account', () => {
    expect(checkTransferReception({ status: 'CLOSED' })).toEqual(
      expect.stringMatching(/closed/i)
    );
  });

  it('allows an active target account', () => {
    expect(checkTransferReception({ status: 'ACTIVE' })).toBeNull();
  });
});

describe('checkTransactionLinkEdit (T5)', () => {
  const leg: TransactionLinkRef = {
    accountId: 'acc-chf',
    amount: -1000,
    transferId: 'tr-1',
    transferRole: 'SOURCE',
  };
  const manual: TransactionLinkRef = {
    accountId: 'acc-chf',
    amount: -20,
    transferId: null,
    transferRole: null,
  };

  it('allows a plain hand-made transaction on create', () => {
    expect(checkTransactionLinkEdit(null, { transferId: null })).toBeNull();
    expect(checkTransactionLinkEdit(null, {})).toBeNull();
  });

  it('refuses a transferId on create', () => {
    expect(checkTransactionLinkEdit(null, { transferId: 'tr-1' })).toEqual(
      expect.stringMatching(/transfer/i)
    );
  });

  it('refuses a transferRole on create', () => {
    expect(checkTransactionLinkEdit(null, { transferRole: 'TARGET' })).toEqual(
      expect.stringMatching(/transfer/i)
    );
  });

  it('refuses to attach a hand-made transaction to a transfer', () => {
    expect(
      checkTransactionLinkEdit(manual, {
        transferId: 'tr-1',
        transferRole: 'TARGET',
      })
    ).toEqual(expect.stringMatching(/transfer/i));
  });

  it('refuses to detach a leg from its transfer', () => {
    expect(checkTransactionLinkEdit(leg, { transferId: null })).toEqual(
      expect.stringMatching(/transfer/i)
    );
  });

  it('refuses to change the account of a leg', () => {
    expect(checkTransactionLinkEdit(leg, { accountId: 'acc-eur' })).toEqual(
      expect.stringMatching(/leg|transfer/i)
    );
  });

  it('refuses to change the amount of a leg', () => {
    expect(checkTransactionLinkEdit(leg, { amount: -900 })).toEqual(
      expect.stringMatching(/leg|transfer/i)
    );
  });

  it('allows values equal to the stored ones (a form sends the whole row)', () => {
    expect(
      checkTransactionLinkEdit(leg, {
        accountId: 'acc-chf',
        amount: -1000,
        transferId: 'tr-1',
        transferRole: 'SOURCE',
      })
    ).toBeNull();
  });

  it('allows editing a hand-made transaction freely', () => {
    expect(
      checkTransactionLinkEdit(manual, { accountId: 'acc-eur', amount: -35 })
    ).toBeNull();
  });
});
