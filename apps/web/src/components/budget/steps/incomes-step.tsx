/**
 * Incomes Step
 *
 * Step 1: Display active income sources for the month, allow confirmation,
 * adjustment, deletion, and creation of new income sources.
 * A source confirmed for the month shows its confirmed amount
 * (`computeMonthExpectedIncome` entries), not its planned amount.
 * Uses ItemList + CreatePanel + EditableItem patterns.
 *
 * @module Components/Budget/Steps/IncomesStep
 */

'use client';

import {
  useIncomes,
  useConfirmIncome,
  useUpdateIncome,
  useDeleteIncome,
} from '@/hooks/use-incomes';
import { IncomeSourceForm } from '@/components/incomes/income-source-form';
import {
  ItemList,
  EditableItem,
  CreatePanel,
  DeleteButton,
} from '@/components/patterns';
import { useMonthTransactions } from '@/hooks/use-transactions';
import { StepLayout } from './step-layout';
import { JSX, useMemo } from 'react';
import {
  computeMonthExpectedIncome,
  type ExpectedIncomeEntry,
  type Income,
} from '@mbongo/shared';

interface IncomesStepProps {
  month: string;
}

/**
 * Income row adapter — wraps EditableItem with income-specific behavior.
 * Owns the confirm/update/delete mutations for a single income source.
 */
function IncomeRow({
  income,
  month,
  expected,
}: {
  income: Income;
  month: string;
  expected?: ExpectedIncomeEntry;
}): JSX.Element {
  const confirm = useConfirmIncome();
  const update = useUpdateIncome();
  const del = useDeleteIncome();

  const isConfirming = confirm.isPending && confirm.variables?.id === income.id;
  const isUpdating = update.isPending && update.variables?.id === income.id;
  const isConfirmed = expected?.confirmed ?? false;
  const amount = expected?.amount ?? income.amount;

  return (
    <EditableItem
      label={income.label}
      meta={
        <>
          {amount.toFixed(2)} {income.currency} — {income.frequency}
          {isConfirmed && ' — confirmé'}
        </>
      }
      amount={amount}
      currency={income.currency}
      actionLabel="Confirmer"
      isPending={isConfirming || isUpdating}
      onConfirm={(amount) =>
        confirm.mutateAsync({ id: income.id, input: { month, amount } })
      }
      actions={
        <DeleteButton
          label="Supprimer"
          message={`Supprimer « ${income.label} » ? Les transactions rattachées seront arrêtées.`}
          onConfirmed={async () => {
            await del.mutateAsync(income.id);
          }}
        />
      }
    />
  );
}

export function IncomesStep({ month }: IncomesStepProps): JSX.Element {
  const { data: incomes, isLoading } = useIncomes({ month });
  const { data: transactions } = useMonthTransactions(month);

  // Confirmed amount of the month replaces the planned one, as in the recap.
  const expectedById = useMemo(() => {
    const confirmed = (transactions ?? []).map((t) => ({
      incomeId: t.incomeId ?? null,
      budgetMonth: t.budgetMonth ?? null,
      amount: t.amount,
    }));
    const { entries } = computeMonthExpectedIncome(
      incomes ?? [],
      confirmed,
      month
    );
    return new Map(entries.map((entry) => [entry.incomeId, entry]));
  }, [incomes, transactions, month]);

  return (
    <StepLayout description="Confirmez vos revenus pour ce mois. Vous pouvez ajuster le montant, créer ou supprimer des sources.">
      <ItemList
        items={incomes}
        isLoading={isLoading}
        emptyState="Aucune source de revenu active pour ce mois."
        renderItem={(income) => (
          <IncomeRow
            income={income}
            month={month}
            expected={expectedById.get(income.id)}
          />
        )}
        footer={
          <CreatePanel
            title="Nouveau revenu"
            addLabel="Ajouter un revenu"
            renderForm={(onSaved) => <IncomeSourceForm onSaved={onSaved} />}
          />
        }
      />
    </StepLayout>
  );
}
