---
id: charge-payment-integrity
status: done
branch: claude/confident-fermat-hqldrx
tier: medium
locked_at: 59f864e
locked_tests:
  - apps/web/__tests__/charge-integrity.test.ts
  - apps/web/__tests__/charge-integrity.service.test.ts
---

# Frame — charge-payment-integrity (change A of the 2026-11-29 audit)

OpenSpec change `openspec/changes/charge-payment-integrity/`: goal in `proposal.md`, criteria in
`specs/*/spec.md`, checklist in `tasks.md`. Rules: WF-3, WF-9, ROLE-1..4, TEST-1..5, BE-1..4.

## Summary

Editing a charge no longer duplicates its paid payments; deleting a charge with paid history is refused instead of erasing it; a reconciled payment cannot go back to PENDING while linked; a charge edit that breaks its schedule answers 422, not 500. Fixes audit items C2, C4, P3, C5. No migration.

## Frame

### Create

None (stubs exist, the Executor replaces their bodies).

### Modify

| Path | Change |
|---|---|
| `packages/shared/src/domain/charge-schedule.ts` | implement `checkChargeSchedule(charge: ChargeScheduleFields): ChargeScheduleIssue[]` (stub). Messages of the four existing create rules stay identical; add `endDate` not before `startDate` (path `endDate`). Compare with `parseISO`/`isBefore`, same-day allowed |
| `packages/shared/src/domain/charge-removal.ts` | implement `checkChargeRemoval` (stub): message mentions « end date » |
| `packages/shared/src/domain/payment-debit.ts` | implement `checkPaymentStatusChange` (stub): message mentions « unlink » |
| `packages/shared/src/domain/schedule.ts` | implement `dedupeGeneratedPayments` (stub). Key `dueDate.slice(0, 7)` when `frequency === 'monthly'` or `type === 'INSTALLMENT'`, else `slice(0, 10)` |
| `packages/shared/src/schemas/charge.ts` | `createChargeSchema.superRefine`: replace the four schedule `addIssue` blocks by `checkChargeSchedule(charge)` issues (same paths and messages); keep the owner and sub-category blocks |
| `apps/web/src/server/charges/charge.service.ts` | `update`: when `touchesSchedule`, build the merged charge (existing + input, dates as ISO strings), run `checkChargeSchedule`, 422 with the first message; this replaces the inline due-day check. After `tx.payment.deleteMany`, read kept payments with `tx.payment.findMany({ where: { chargeId: id }, select: { dueDate: true } })` and pass `dedupeGeneratedPayments(generated, kept.map(...toISOString), { type, frequency })` to `createMany` (refactor `generateAndStorePayments` to accept the kept list). `remove`: `prisma.payment.findMany({ where: { chargeId: id }, include: { transaction: true } })`, `checkChargeRemoval(rows)` → `HttpError(409, { message })`; then one `prisma.$transaction`: `tx.transaction.deleteMany` of the `AUTO_DEBIT_NOTE` transactions of those payments, then `tx.charge.delete({ where: { id } })` |
| `apps/web/__tests__/charge.service.test.ts`, `m2-charge.service.test.ts` | done by the Advisor: mocks of the new `payment.findMany` / `transaction.deleteMany` calls |
| `apps/web/src/server/payments/payment.service.ts` | `update`: right after computing `hasAutoDebit`, `checkPaymentStatusChange({ transactionId: existing.transactionId, hasAutoDebit }, input)` → `HttpError(422, { message })` |
| `apps/web/src/components/charges/charge-detail.tsx`, `apps/web/src/components/charges/charge-edit-form.tsx` | delete confirmation: « Supprimer « <label> » ? Impossible si des échéances sont payées : fixez alors une date de fin. » |
| `ARCHITECTURE.md` | registry rows for the four functions (CTX-3) |

Advisor only (never the Executor): `specs/current/charge-management/spec.md`, `specs/current/payment-schedule/spec.md`.

### Read (allow-list)

- `ARCHITECTURE.md`, this change folder, the files above, `apps/web/src/server/common/http.ts`.

### Reuse

- `AUTO_DEBIT_NOTE`, `paymentDebitAction` (payment-debit.ts), `generatePayments` (schedule.ts), `HttpError`.

### Libraries

- date-fns (`parseISO`, `isBefore`) only. No new dependency.

### Forbidden

- Schema, migration, other files, locked tests. No `useEffect`, no logic in controllers. No change to `paymentDebitAction`.
- Checks before commit: `.agents-fw/scripts/test-lock.sh openspec/changes/charge-payment-integrity/frame.md`, `npm run test`, `npm run typecheck`, `npm run lint`.

## Tests

### Locked

- `apps/web/__tests__/charge-integrity.test.ts` — pure rules (dedupe, removal, schedule, status change).
- `apps/web/__tests__/charge-integrity.service.test.ts` — service wiring: edit does not duplicate a PAID month, merged check 422, delete 409 / transactional delete, reconciled payment 422.

Proof of failure: `cd apps/web && npx jest __tests__/charge-integrity` → 23 failing (at 1b9c0da) (stubs throw `not implemented`; services still use the old behaviour).

### Proposed by the Executor

| Path | What it covers | Status |
|---|---|---|

### Test change requests

| Test | Reason | Proposal | Decision |
|---|---|---|---|

## Handoffs
