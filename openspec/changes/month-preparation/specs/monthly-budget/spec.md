## ADDED Requirements

### Requirement: Récapitulatif aligné sur le plan du mois

Le récapitulatif du parcours SHALL afficher les mêmes montants que le plan du mois du tableau de bord (`computeMonthPlan`) : les échéances persistées et les échéances prévues non encore persistées comptent, hors paiements annulés ou échoués ; `échéances + provisions = charges` et `revenus − charges = reste à vivre`.

#### Scenario: Échéance prévue non persistée

- **GIVEN** un mois dont seul le loyer est persisté et dont l'assurance est seulement prévue
- **WHEN** le récapitulatif s'affiche
- **THEN** les échéances comptent le loyer et l'assurance, comme sur le tableau de bord

### Requirement: Terminer la préparation

« Terminer » SHALL marquer le mois préparé, enregistrer le solde de départ des comptes actifs qui n'en ont pas encore pour un mois commencé (courant ou passé), puis ouvrir le tableau de bord sur le mois préparé (`/?month=AAAA-MM`). Un solde déjà enregistré SHALL rester inchangé ; un mois futur n'enregistre aucun solde. En cas d'échec l'utilisateur SHALL voir un message d'erreur et rester sur le parcours.

#### Scenario: Terminer le mois courant

- **GIVEN** le dernier écran du parcours du mois courant, un compte avec un solde enregistré et un sans
- **WHEN** l'utilisateur termine
- **THEN** le solde de départ suggéré du second compte est enregistré, le premier reste inchangé et le tableau de bord s'ouvre sur ce mois

#### Scenario: Terminer le mois suivant

- **GIVEN** le parcours du mois suivant
- **WHEN** l'utilisateur termine
- **THEN** le mois est marqué préparé, aucun solde de départ n'est enregistré et le tableau de bord s'ouvre sur le mois suivant

#### Scenario: Échec de préparation

- **GIVEN** une préparation qui échoue
- **WHEN** l'utilisateur termine
- **THEN** un message d'erreur est affiché et le parcours reste ouvert

### Requirement: Entrée vers le mois suivant

Le tableau de bord SHALL proposer la préparation du mois courant et celle du mois suivant, et rien pour les autres mois. La carte du mois courant SHALL offrir un lien « Préparer <mois suivant> ». Le mois consulté SHALL être lu dans l'URL (`?month=AAAA-MM`, défaut : mois courant).

#### Scenario: Mois suivant

- **GIVEN** le mois suivant consulté
- **WHEN** le tableau de bord s'affiche
- **THEN** la carte propose de préparer ce mois (ou de le modifier s'il l'est)

#### Scenario: Mois lointain

- **GIVEN** un mois consulté à plus d'un mois d'aujourd'hui
- **WHEN** le tableau de bord s'affiche
- **THEN** aucune carte de préparation n'est affichée

### Requirement: Fenêtre de préparation

`PUT /api/monthly-budgets/{month}` SHALL refuser en 422 un mois à plus de 12 mois avant ou après le mois courant (bornes incluses) et SHALL refuser en 400 un corps qui n'est pas un objet JSON valide.

#### Scenario: Mois hors fenêtre

- **GIVEN** le mois courant 2026-11
- **WHEN** la préparation de 2027-12 est demandée
- **THEN** la réponse est 422 et rien n'est enregistré

#### Scenario: Corps invalide

- **GIVEN** un corps qui n'est pas du JSON
- **WHEN** la préparation est demandée
- **THEN** la réponse est 400
