## ADDED Requirements

### Requirement: Reste à vivre de fin de mois

Pour un mois passé ou courant, la carte patrimoine SHALL afficher « Reste à vivre fin <mois> » : la somme en EUR des soldes de fin de mois des comptes actifs hors épargne (cartes de crédit comprises), issus de la même projection que le total de la carte (départs enregistrés compris), avec la mention « avant dépenses courantes ». Elle SHALL afficher « dont épargne » : la même somme sur les comptes d'épargne actifs. Un compte CHF sans taux connu SHALL rendre ces montants indisponibles. Un mois futur ne SHALL afficher ni l'un ni l'autre.

#### Scenario: Foyer avec un compte à découvert

- **GIVEN** décembre 2026, un compte joint projeté à 1 409,71 EUR, un compte courant projeté à −558,52 EUR, un compte CHF projeté à 120 CHF et 1 CHF = 1,07 EUR
- **WHEN** la carte patrimoine s'affiche
- **THEN** le reste à vivre fin décembre vaut 979,59 EUR et l'épargne n'y est pas comptée

#### Scenario: Départ enregistré

- **GIVEN** un compte dont le départ de décembre est enregistré à −2 578 EUR alors que son solde du jour est différent
- **WHEN** le reste à vivre est calculé
- **THEN** il part du départ enregistré, pas du solde du jour

### Requirement: Échéances antérieures non réglées

Pour le mois affiché, la carte SHALL signaler les paiements `PENDING` de charges non provisionnées, échus avant le premier jour du mois, sur un compte ancré par un départ enregistré : « N échéances d'avant <mois> non réglées (X €) — non déduites », avec un lien vers `/schedule`. Ces paiements ne SHALL pas modifier le solde d'un compte ancré. Sans paiement concerné, le bandeau SHALL être absent.

#### Scenario: Échéances de novembre restées en attente

- **GIVEN** décembre 2026, un compte ancré et deux paiements `PENDING` de novembre sur ce compte (34,36 EUR et 711 EUR)
- **WHEN** la carte s'affiche
- **THEN** le bandeau annonce 2 échéances d'avant décembre non réglées et le solde projeté du compte est inchangé

#### Scenario: Compte non ancré

- **GIVEN** un compte sans départ enregistré pour le mois et un paiement `PENDING` du mois précédent sur ce compte
- **WHEN** la carte s'affiche
- **THEN** le paiement est déduit du solde projeté et n'apparaît pas dans le bandeau

### Requirement: Détail d'une ligne de compte

Chaque ligne de compte de la carte patrimoine SHALL pouvoir se déplier et montrer d'où vient son solde : le départ (enregistré, du jour ou fin de mois), puis les revenus, virements reçus, virements envoyés, charges, règlements de carte et autres mouvements du mois, et le solde final. La somme du départ et des mouvements SHALL égaler le solde affiché.

#### Scenario: Compte à découvert expliqué

- **GIVEN** un compte ancré à −2 578 EUR, un virement reçu de 4 972,38 EUR, un virement envoyé de 1 404 EUR et 1 548,90 EUR de charges de décembre
- **WHEN** l'utilisateur déplie la ligne du compte
- **THEN** il voit ces quatre montants et le solde de −558,52 EUR

### Requirement: Charge dans une autre devise que son compte

Une échéance `PENDING` dont la devise diffère de celle de son compte SHALL être convertie au taux courant avant d'être déduite du solde projeté (CHF → EUR : montant × taux ; EUR → CHF : montant ÷ taux). Sans taux, le montant SHALL être déduit tel quel.

#### Scenario: Charge CHF sur un compte EUR

- **GIVEN** une échéance `PENDING` de 10 CHF sur un compte EUR et 1 CHF = 1,07 EUR
- **WHEN** le solde de fin de mois est projeté
- **THEN** 10,70 EUR sont déduits

## REMOVED Requirements

### Requirement: Patrimoine net des charges dues

**Reason**: the lines used today's raw balances while the card headline uses the anchored projection, so they never reconciled; overdue payments were silently counted.
**Migration**: replaced by « Reste à vivre de fin de mois » and « Échéances antérieures non réglées ».
