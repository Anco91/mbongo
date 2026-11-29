# Audit fonctionnel Mbongo — budget, charges, comptes, transferts, préparation de mois

## Context

Audit demandé sur les fonctions principales : créer un budget, créer/supprimer une charge, créer/modifier/supprimer un compte, transferts, préparer un mois à l'avance, préparer un nouveau mois. Audit en lecture seule (3 explorateurs + vérifications ciblées). Aucun code modifié. Légende : **vérifié** = relu dans le code par moi ; **lu seulement** = rapport d'explorateur, non reproduit. `npm run test` : base verte : 78 suites, 813 tests passés (résultat Turbo en cache). Les bugs ci-dessous ne sont donc couverts par aucun test existant.

**Dernière passe (2026-11-29)** : `DELETE /api/accounts/:id` existe → A3 atteignable par l'API (pas par l'UI) ; T6 (statut lu hors transaction, aucun contrôle du compte cible clos) **vérifié** ; T5 (`transferId`/`transferRole` persistés à la création de transaction) **vérifié** ; B2 **nuancé** : `missingPayments` filtre par date exacte, et comme il n'y a pas de rattrapage des mois passés, un mois passé affiche toujours les échéances théoriques des charges dont `startDate` le précède (reconstruction voulue ?) — à trancher par un test, pas un bug avéré.

## Réponses directes

- **Préparer M+1 / M+2 ?** Techniquement oui : `/budget/[mois]` accepte tout mois valide (lu seulement). Mais **aucun point d'entrée UI** : `budget-preparation-card` ne s'affiche que pour le mois courant (lu seulement). Il faut taper l'URL.
- **Nouveau mois : peut-on préparer son budget ?** Oui. Sans ligne `MonthlyBudget`, la carte affiche « à préparer ». Les paiements existent déjà (génération anticipée à la création de la charge, horizon 5 ans / 72 mensualités). Aucune action au changement de mois.
- **Réserves** : « Terminer » ne gère pas les erreurs, redirige vers `/` (mois courant, pas le mois préparé) et n'enregistre aucun solde de départ ; le récap peut sous-compter les charges (gap 1) ; pas de « dé-préparer » un mois.

## Constats par fonctionnalité (gravité)

### Charges
| # | Constat | Gravité | Statut |
|---|---|---|---|
| C4 | `DELETE /api/charges/:id` = `prisma.charge.delete` (charge.service.ts `remove`) ; `Payment.charge` est `onDelete: Cascade` (schema.prisma:190) → **tous** les paiements, PAYÉS inclus, disparaissent. Les transactions auto-débit (`Payment.transactionId`) ne sont pas supprimées : orphelines, elles faussent les soldes à vie. L'UI promet « historique des paiements conservé » → contradiction. | **Critique** | vérifié |
| C2 | Édition de montant/jour/dates : seuls les paiements PENDING non rapprochés sont supprimés, puis régénération sans dédoublonnage. Mensuel : le paiement du mois courant déjà PAYÉ + un nouveau PENDING = doublon ; INSTALLMENT : les N échéances sont recréées, les payées dupliquées. Aucune contrainte (`chargeId`,`dueDate`). | **Critique** | vérifié (charge.service.ts:125-153, schedule.ts:185-205) |
| C5 | `updateChargeSchema` = `.partial()` sans refinements : TEMPORARY sans `endDate`, INSTALLMENT sans `installments` → erreur brute → 500. `endDate >= startDate` jamais contrôlé. | Haut | lu seulement |
| C6 | Création : compte clôturé accepté ; devise charge ≠ devise compte acceptée (échoue plus tard au paiement, 422) ; INSTALLMENT montant/N non arrondi. Changer `accountId` ne déplace pas les débits existants. | Moyen | lu seulement |

### Paiements
| P3 | Paiement rapproché à une vraie transaction puis `status: PENDING` : `planPaymentDebit` renvoie `none` (payment-debit.ts:~79) → statut PENDING avec `transactionId` et `paidAt` conservés. | Haut | vérifié (chemin de code) |
| P4 | `create` accepte `status: PAID` sans débit ni `paidAt`. Rapprochement sans contrôle signe/compte/devise/montant. Payer sur compte clôturé ou paiement CANCELLED/FAILED accepté. | Moyen | lu seulement |

### Comptes
| A1 | Clôture (`close`) : aucun contrôle des paiements PENDING, charges actives, transferts ESTIMATED, revenus, cartes adossées. La clôture n'est appliquée que dans les transferts ; charge, transaction, paiement, phase 2 l'ignorent. `update` peut rouvrir ou clôturer sans `closedAt`. | Haut | lu seulement |
| A2 | `update` change `currency`/`accountType` librement même avec historique → 422 ultérieurs. Auto-lien `linkedAccountId == id` non refusé. | Moyen | lu seulement |
| A3 | Suppression dure (`remove`) : ne contrôle pas transferts entrants, revenus, cartes adossées ; `MonthStartBalance` supprimés en cascade. **Mais** `app/api/accounts/[id]/` n'a que `route.ts` et `close` : à vérifier si un DELETE existe. L'UI ne fait que clôturer. Probablement latent. | Bas à vérifier | `ls` vérifié, route non lue |
| A4 | Formulaire d'édition compte/charge : « Chargement… » indéfini si le fetch échoue (pas d'état d'erreur). | Moyen | lu seulement |

### Transferts
| T1 | Hook `use-transfers.ts` n'invalide que `['transfers']` (l. 54/74/88) alors que `transfer.service.ts` crée des transactions : soldes, dashboard et liste des comptes périmés ≥ 60 s. | **Haut** | vérifié |
| T4 | Transfert ESTIMATED puis clos : jambe SOURCE reste, pas de TARGET, phase 2 refusée (409), pas de réouverture ; `checkTransferLegs` ne le signale pas et n'est branché nulle part. Aucun delete/edit de transfert : une erreur ne se corrige pas. | Haut | lu seulement |
| T5 | `createTransactionSchema` accepte `transferId`/`transferRole` ; `transaction.update` peut modifier montant/compte d'une jambe → invariants cassés. | Haut | lu seulement |
| T6 | Phase 2 : double soumission concurrente → deux jambes TARGET (statut lu hors transaction) ; frais négatifs non contrôlés ; « Clore » sans confirmation ; formulaire phase 2 silencieux si montant invalide. | Moyen | lu seulement |

### Budget / préparation de mois
| B1 | Le récap (`recap-step.tsx` l.82) utilise `computeMonthlyBudget` sur les paiements persistés ; le dashboard utilise `computeMonthPlan` (paiements manquants inclus) → deux totaux différents hors horizon / paiements supprimés. | Moyen | vérifié |
| B2 | `expectedMonthPayments` appelle `missingPayments(charge, own, firstDayOfMonth)` : pour un mois passé, peut inventer l'échéance d'une charge créée après ce mois. | Moyen | lu seulement (`missingPayments` non relu) |
| B3 | « Terminer » : pas de catch, `router.push('/')`, aucun solde de départ enregistré. Étape wizard non gardée dans l'URL. | Moyen | lu seulement |
| B4 | PUT budget/soldes : aucune borne de mois ; `parseBody(...).catch(() => ({}))` avale un corps invalide ; `preparedAt` du schéma ignoré. | Bas | lu seulement |
| B5 | Fuseaux : `monthBounds`/`currentMonthKey` en heure locale, paiements en UTC minuit ; `ChargeService` utilise `startOfDay(new Date())` serveur. Risque la 1re heure du mois. | Bas (CH/EU) | lu seulement |
| B6 | Clé `['dashboard']` invalidée (`use-monthly-budget.ts:56`, `use-incomes.ts:185,207`) mais utilisée par aucune requête : invalidation sans effet. `useSaveMonthStartBalances` n'invalide pas le dashboard. | Moyen | lu seulement |
| B7 | Dérive : spec « Modifier/Supprimer » vs code « Ajuster/Fermer » ; segment `[mois]` en français (règle URL anglaises) ; `BudgetGuard` ne suit pas `PrefetchGuard`. | Bas | lu seulement |

## Plan de remédiation (changes OpenSpec, 1 change = 1 branche = 1 PR)

Décisions par défaut retenues (AUTO-1, à consigner dans chaque `design.md`) : suppression de charge **bloquée (409) si des paiements PAYÉS existent**, sinon suppression + auto-débits ; arrêt doux = `endDate` ; entrée M+1 = **lien « Préparer <mois suivant> » sur la carte** dès que le mois affiché est futur ou courant non préparé.

- **A — Intégrité charges/paiements** : C2 (dédoublonnage par `chargeId`+`dueDate` à la régénération), C4 (409 si PAYÉS, sinon supprimer aussi les auto-débits), P3, C5 (raffinements sur update). Frame > Modify : `specs/current/charges/spec.md` (nom réel à confirmer).
- **B — Transferts** : T1 (invalider `accounts`, `transactions`), T4 (réouverture ou refus de clore ESTIMATED), T5 (refuser `transferId`/`transferRole` côté API publique et garde d'édition des jambes), T6 (statut dans la transaction).
- **C — Comptes** : A1 (garde de clôture + contrôle compte clôturé sur charge/transaction/paiement/phase 2), A2, A3 (garde complète si DELETE exposé, sinon retirer le code mort).
- **D — Préparation de mois** : B1 (récap via `computeMonthPlan`), B2, B3 (catch, redirection vers le mois préparé), entrée UI M+1, B4, B6.
- **E — États d'erreur formulaires** : A4.

Chaque change qui modifie un comportement visible liste `specs/current/<capability>/spec.md` sous Frame > Modify (SPEC-2). Tests (TEST-1..3) : fonctions pures et services seulement, un test rouge par bug confirmé écrit d'abord ; pas de tests UI.

## Vérification

1. Exécuter `npm run test`, `npm run typecheck`, `npm run lint` depuis la racine pour la base (non faite ici).
2. Pour C2, C4, P3, T1/T5, B2 : écrire d'abord un test Jest rouge dans `apps/web/__tests__/` (services avec base de test, ou domaine pur dans `packages/shared`), puis corriger.
3. Relire `missingPayments`, `app/api/accounts/[id]/route.ts`, les contrôleurs paiements/transactions et les routes non lues avant d'ouvrir A, B, C.

## NEXT SESSION

1. Lancer la base de tests ; relire les fichiers « lu seulement » ci-dessus (priorité : `missingPayments`, route comptes DELETE, `payments.controller.ts`).
2. Ouvrir le change A (C2, C4, P3) avec tests rouges d'abord.
3. Puis B (T1 est le plus rapide : une ligne d'invalidation).
