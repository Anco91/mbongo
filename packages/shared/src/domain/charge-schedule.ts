/**
 * Charge schedule rules — the cross-field checks shared by creation and edit.
 * A patch is merged with the stored charge first, then checked here. Pure.
 *
 * @packageDocumentation
 */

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
  _charge: ChargeScheduleFields
): ChargeScheduleIssue[] {
  throw new Error('not implemented');
}
