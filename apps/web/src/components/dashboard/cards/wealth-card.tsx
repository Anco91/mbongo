/**
 * Wealth Card — patrimoine consolidé, état du jour (M3, repris M4).
 * The consolidated computation stays in the parent; this component
 * only formats and renders.
 *
 * @module Components/Dashboard/Cards/WealthCard
 */

'use client';

import Link from 'next/link';
import type {
  BalanceExplanation,
  ConsolidatedBalance,
  FlowCategory,
  NetWorthTerm,
  WealthView,
} from '@mbongo/shared';
import { useDisplayCurrency } from '@/components/providers/display-currency-provider';
import { formatAmount, formatDate } from '@/lib/format';
import { monthNameLabel } from '@/lib/month-navigation';
import { Card, CardContent } from '@/components/ui/card';
import { JSX } from 'react';

interface WealthCardProps {
  consolidated: ConsolidatedBalance;
  /** Taux courant affiché (pour la conversion parallèle). */
  rate: number | null;
  /** Chiffres du mois choisi (soldes, ou budget seul pour un mois futur). */
  view: WealthView;
  /**
   * Mois du curseur, `YYYY-MM` : libellés « Projeté fin <mois> »,
   * « Reste à vivre fin <mois> », échéances en retard et budget d'un mois futur.
   */
  selectedMonth?: string;
}

const START_LABELS: Record<BalanceExplanation['startKind'], string> = {
  saved: 'enregistré',
  today: "aujourd'hui",
  monthEnd: 'fin de mois',
};

const FLOW_LABELS: Array<[FlowCategory, string]> = [
  ['income', 'Revenus'],
  ['transferIn', 'Virements reçus'],
  ['transferOut', 'Virements envoyés'],
  ['charge', 'Charges'],
  ['card', 'Carte'],
  ['other', 'Autres'],
];

function ExplanationLine({
  label,
  amount,
  currency,
}: {
  label: string;
  amount: number;
  currency: string;
}): JSX.Element {
  return (
    <div className="flex justify-between">
      <dt>{label}</dt>
      <dd className="tabular-nums">{formatAmount(amount, currency)}</dd>
    </div>
  );
}

function NetWorthTermRow({
  term,
  explanation,
}: {
  term: NetWorthTerm;
  explanation?: BalanceExplanation;
}): JSX.Element {
  const isOverdraft = term.kind === 'overdraft';
  return (
    <li>
      <details>
        <summary className="flex cursor-pointer items-baseline gap-1.5">
          <span aria-hidden="true">{isOverdraft ? '−' : '+'}</span>
          <span className="tabular-nums">
            {formatAmount(Math.abs(term.balance), term.currency)}
          </span>
          <span className="truncate">
            {term.name}
            {isOverdraft && ' découvert'}
          </span>
        </summary>
        {explanation && (
          <dl className="ml-4 mt-1 space-y-0.5 text-slate-500">
            <ExplanationLine
              label={`Départ (${START_LABELS[explanation.startKind]})`}
              amount={explanation.start}
              currency={term.currency}
            />
            {FLOW_LABELS.filter(([key]) => explanation.flows[key] !== 0).map(
              ([key, label]) => (
                <ExplanationLine
                  key={key}
                  label={label}
                  amount={explanation.flows[key]}
                  currency={term.currency}
                />
              )
            )}
            <ExplanationLine
              label="= solde"
              amount={explanation.end}
              currency={term.currency}
            />
          </dl>
        )}
      </details>
    </li>
  );
}

function FutureBudgetCard({
  view,
  month,
}: {
  view: WealthView;
  month?: string;
}): JSX.Element {
  const { displayCurrency, convert } = useDisplayCurrency();
  const { incomeTotal, chargesTotal, remaining } = view.budget;
  const rows: Array<[string, number, boolean]> = [
    ['Revenus prévus', incomeTotal, false],
    ['Charges prévues', chargesTotal, false],
    ['Reste à vivre (budget)', remaining, true],
  ];
  return (
    <Card className="rounded-xl">
      <CardContent className="pt-5">
        <p className="text-xs text-slate-500">
          Budget de {month ? monthNameLabel(month) : 'ce mois'} · le solde des
          comptes n&apos;est pas connu avant le début du mois
        </p>
        <dl className="mt-3 space-y-0.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
          {rows.map(([label, amount, strong]) => (
            <div
              key={label}
              className={`flex justify-between ${strong ? 'font-medium text-slate-900' : ''}`}
            >
              <dt>{label}</dt>
              <dd className="tabular-nums">
                {formatAmount(convert(amount), displayCurrency)}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

export function WealthCard({
  consolidated,
  rate,
  view,
  selectedMonth,
}: WealthCardProps): JSX.Element {
  const { displayCurrency, convert } = useDisplayCurrency();
  const { rateSource } = useDisplayCurrency();
  const { terms } = view;
  const totalEur = view.totalEur;
  const isProjected = view.state !== 'past';
  const { summary } = view;
  const monthLabel = selectedMonth ? monthNameLabel(selectedMonth) : 'ce mois';

  if (view.kind === 'budget') {
    return <FutureBudgetCard view={view} month={selectedMonth} />;
  }

  return (
    <Card
      tabIndex={0}
      className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
    >
      <CardContent className="pt-5">
        <p className="text-xs text-slate-500">
          {isProjected && selectedMonth
            ? `Projeté fin ${monthNameLabel(selectedMonth)}`
            : 'Patrimoine consolidé'}
          {consolidated.rateDate &&
            (rateSource === 'live'
              ? ` · au taux du ${formatDate(consolidated.rateDate)} · BCE`
              : ` · dernier taux connu du ${formatDate(consolidated.rateDate)}`)}
        </p>
        <div className="mt-1 flex items-end justify-between">
          <div>
            <p className="text-3xl font-semibold tracking-tight text-slate-900">
              {consolidated.isAvailable && totalEur !== null
                ? formatAmount(convert(totalEur), displayCurrency)
                : 'Taux indisponible'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              ≈{' '}
              {formatAmount(
                displayCurrency === 'EUR'
                  ? rate && rate > 0
                    ? convert(totalEur ?? 0) / rate
                    : (consolidated.totalChf ?? 0)
                  : (consolidated.totalEur ?? 0),
                displayCurrency === 'EUR' ? 'CHF' : 'EUR'
              )}{' '}
              en parallèle
            </p>
          </div>
        </div>
        {summary && (
          <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <p>Reste à vivre fin {monthLabel}</p>
            <p className="text-2xl font-semibold tracking-tight text-slate-900">
              {summary.remainingToLiveEur !== null
                ? formatAmount(
                    convert(summary.remainingToLiveEur),
                    displayCurrency
                  )
                : 'indisponible'}
            </p>
            <p className="text-slate-500">avant dépenses courantes</p>
            <p className="mt-1 flex justify-between">
              <span>dont épargne</span>
              <span className="tabular-nums">
                {summary.savingsEur !== null
                  ? formatAmount(convert(summary.savingsEur), displayCurrency)
                  : 'indisponible'}
              </span>
            </p>
          </div>
        )}
        {summary && summary.overdue.count > 0 && (
          <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {summary.overdue.count} échéance
            {summary.overdue.count > 1 ? 's' : ''} d&apos;avant {monthLabel} non
            réglée{summary.overdue.count > 1 ? 's' : ''}
            {summary.overdue.totalEur !== null &&
              ` (${formatAmount(convert(summary.overdue.totalEur), displayCurrency)})`}{' '}
            — non déduites.{' '}
            <Link href="/schedule" className="font-medium underline">
              Voir les échéances
            </Link>
          </p>
        )}
        {terms.length > 0 && (
          <ul
            aria-label="Détail du patrimoine"
            className="mt-3 hidden space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600 group-focus-within:block group-hover:block [@media(hover:none)]:block"
          >
            {terms.map((term) => (
              <NetWorthTermRow
                key={term.accountId}
                term={term}
                explanation={view.explanations[term.accountId]}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
