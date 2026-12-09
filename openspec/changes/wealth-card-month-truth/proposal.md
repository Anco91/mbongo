## Why

The household prepared the December budget and could not read the wealth card. Each account line of the anchored projection is right, but nothing explains it, so an overdrawn line looks wrong. The lines under the headline (« dont charges dues », « Patrimoine net », « Reste à vivre (comptes) ») use today's raw balances and ignore the saved start balances, so the card never reconciles with its own headline (D1). The « charges dues » include unpaid payments of earlier months that the anchored projection leaves out, and nothing flags them (D2). No account line says where its number comes from (D3). A charge paid in CHF from an EUR account is subtracted without conversion (D5).

## What changes

- The wealth card of a past or current month shows the household « Reste à vivre fin <mois> » (active non-savings accounts, projected end-of-month balances, EUR) and « dont épargne », both from the same projection as the headline. The three « today » lines go away.
- When accounts anchored on a saved start still carry PENDING payments of earlier months, a banner says « N échéances d'avant <mois> non réglées (X €) — non déduites » and links to `/schedule`.
- Each account line can be unfolded: start (saved, today or month end), incomes, transfers received, transfers sent, charges, card settlements, other, and the end balance.
- A PENDING payment in a currency other than its account's is converted at the rate before it is subtracted.

## Out of scope

- D4 (income confirmation not visible in the wizard): separate fast-track change (UI only, 3 files).
- Bulk « mark as paid » of overdue payments: the banner links to the existing `/schedule` page.
- Automatic matching of a bank statement with payments on `/import`: next change.
- Generation of the anchor month's payments (`schedule.ts`), currency check at charge creation (audit C6).
- Day-to-day card spending not planned as charges: the remaining is shown « avant dépenses courantes ».
