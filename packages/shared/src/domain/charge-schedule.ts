/**
 * Charge schedule rules — the cross-field checks shared by creation and edit.
 * A patch is merged with the stored charge first, then checked here. Pure.
 *
 * @packageDocumentation
 */

import { isBefore, parseISO } from 'date-fns';
import type { Charge } from '../schemas/charge';

/** Fields of a charge that the schedule rules look at (dates as ISO strings). */
export interface ChargeScheduleFields {
  type: Charge['type'];
  frequency: Charge['frequency'];
  startDate: string;
  endDate: string | null;
  installments: number | null;
  dueDay: number | null;
}

/** One broken rule, anchored on the field to correct. */
export interface ChargeScheduleIssue {
  path: 'frequency' | 'endDate' | 'installments' | 'dueDay';
  message: string;
}

/**
 * Every broken schedule rule of a charge (empty when valid): frequency for
 * FIXED_RECURRING/TEMPORARY, end date for TEMPORARY, installment count for
 * INSTALLMENT, due day only for monthly, and end date not before start date.
 */
export function checkChargeSchedule(
  charge: ChargeScheduleFields
): ChargeScheduleIssue[] {
  const issues: ChargeScheduleIssue[] = [];
  if (
    (charge.type === 'FIXED_RECURRING' || charge.type === 'TEMPORARY') &&
    !charge.frequency
  ) {
    issues.push({
      path: 'frequency',
      message: 'Frequency is required for recurring charges',
    });
  }
  if (charge.type === 'TEMPORARY' && !charge.endDate) {
    issues.push({
      path: 'endDate',
      message: 'End date is required for temporary charges',
    });
  }
  if (charge.type === 'INSTALLMENT' && !charge.installments) {
    issues.push({
      path: 'installments',
      message: 'Installment count is required',
    });
  }
  if (charge.dueDay !== null && charge.frequency !== 'monthly') {
    issues.push({
      path: 'dueDay',
      message: 'Due day is only allowed for monthly charges',
    });
  }
  if (
    charge.endDate &&
    isBefore(parseISO(charge.endDate), parseISO(charge.startDate))
  ) {
    issues.push({
      path: 'endDate',
      message: 'End date cannot be before start date',
    });
  }
  return issues;
}
