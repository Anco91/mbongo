## 1. Domain
- [ ] 1.1 Implement `checkChargeSchedule` and use it in `createChargeSchema.superRefine`
- [ ] 1.2 Implement `checkChargeRemoval`, `checkPaymentStatusChange`, `dedupeGeneratedPayments`

## 2. Services
- [ ] 2.1 `ChargeService.update`: merged check (422), dedupe against kept payments after `deleteMany`
- [ ] 2.2 `ChargeService.remove`: load payments, refuse 409, delete auto debits + charge in one transaction
- [ ] 2.3 `PaymentService.update`: `checkPaymentStatusChange` before any write (422)

## 3. UI text and registry
- [ ] 3.1 Delete confirmation text in `charge-detail.tsx` and `charge-edit-form.tsx`
- [ ] 3.2 Registry rows in `ARCHITECTURE.md`
