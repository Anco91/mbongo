# account-management Specification

## Purpose

Gérer les comptes bancaires du foyer (CHF/EUR, courant/épargne/carte de crédit, actif/clos) et les rendre visibles : API complète (le service existe) et UI de liste/création. Socle de la consolidation F1 du cahier des charges.

## Requirements

### Requirement: Lister les comptes

L'API SHALL exposer `GET /api/accounts` (filtre validé par zod : devise, statut, type, propriétaire). L'UI comptes SHALL afficher chaque compte avec son nom, sa banque, sa devise, son type et son solde calculé (solde d'ouverture + somme des transactions signées) — les comptes clos n'apparaissent pas dans la vue courante.

#### Scenario: Liste des comptes actifs

- **WHEN** l'utilisateur ouvre la page Comptes
- **THEN** tous les comptes au statut `ACTIVE` sont affichés avec leur solde calculé et leur devise d'origine

#### Scenario: Compte clos masqué de la vue courante

- **WHEN** un compte a le statut `CLOSED`
- **THEN** il n'apparaît plus dans la liste des comptes de l'UI (l'historique reste conservé en base)

#### Scenario: Requête invalide rejetée

- **WHEN** `GET /api/accounts?currency=USD` est appelé (devise hors CHF/EUR)
- **THEN** la réponse est 400 avec un message de validation lisible

### Requirement: Créer un compte

L'API SHALL exposer `POST /api/accounts` acceptant : nom (requis), banque (optionnel), devise `CHF`/`EUR`, type (`CURRENT`/`CREDIT_CARD`/`JOINT`/`SAVINGS`), propriétaire (id de membre optionnel), découvert autorisé (défaut 0), carte à débit différé (défaut false), jour de facturation (optionnel), compte de règlement (`linkedAccountId`, requis uniquement pour `CREDIT_CARD`), solde d'ouverture (défaut 0). L'UI SHALL proposer une page de création dédiée avec ces champs, le sélecteur de propriétaire alimenté par la liste des membres et, pour une carte de crédit, le sélecteur « Prélèvement sur » alimenté par les comptes actifs. Le composant `AccountCreateForm` SHALL accepter une prop optionnelle `onSaved?: (account: Account) => void` pour permettre son intégration inline dans le wizard de préparation mensuelle (mode "inline" vs mode "page dédiée").

#### Scenario: Création d'un compte courant CHF

- **WHEN** l'utilisateur crée un compte "UBS Courant", devise CHF, type `CURRENT`, propriétaire Anco
- **THEN** le compte est créé au statut `ACTIVE`, visible immédiatement dans la liste avec son solde d'ouverture

#### Scenario: Compte en devise inconnue rejeté

- **WHEN** la création est soumise avec une devise hors CHF/EUR
- **THEN** la réponse est 400 (validation zod) et le compte n'est pas créé

#### Scenario: Propriétaire inconnu rejeté lisiblement

- **WHEN** la création est soumise avec un identifiant de membre inexistant
- **THEN** la réponse est 422 avec un message "membre inconnu" — pas d'erreur 500

#### Scenario: Carte de crédit avec compte de règlement

- **WHEN** l'utilisateur crée "Carte UBS (crédit)", type `CREDIT_CARD`, avec le compte de règlement "UBS Courant"
- **THEN** la carte est créée avec le lien de règlement vers UBS Courant

#### Scenario: Intégration inline dans le wizard

- **GIVEN** le wizard de préparation mensuelle affiche l'étape Comptes
- **WHEN** l'utilisateur clique sur "Ajouter un compte"
- **THEN** le formulaire `AccountCreateForm` s'affiche inline (pas de navigation) avec la prop `onSaved` qui ferme le panneau et rafraîchit la liste

#### Scenario: Mode page dédiée inchangé

- **GIVEN** l'utilisateur est sur la page `/accounts/new`
- **WHEN** il crée un compte
- **THEN** le comportement est inchangé (redirect vers la liste après succès)

### Requirement: Invariants du compte de règlement

Le champ `linkedAccountId` SHALL être refusé pour tout type de compte autre que `CREDIT_CARD` (400). Pour une carte de crédit, un `linkedAccountId` inexistant SHALL être rejeté en 422 lisible ("compte de règlement inconnu"). Un compte à débit différé (`deferredCard`) SHALL être traité comme son propre compte de règlement sans champ dédié.

#### Scenario: Lien sur compte courant refusé

- **WHEN** la création d'un compte `CURRENT` est soumise avec un `linkedAccountId` renseigné
- **THEN** la réponse est 400 et aucune valeur n'est persistée

#### Scenario: Compte de règlement inconnu rejeté lisiblement

- **WHEN** la création d'une carte de crédit est soumise avec un identifiant de compte de règlement inexistant
- **THEN** la réponse est 422 avec un message "compte de règlement inconnu" — pas d'erreur 500

### Requirement: Ancre de solde manuelle (snapshot)

L'API SHALL exposer `POST /api/snapshots` enregistrant le solde réel déclaré d'un compte à une date t (compte, date, solde, note optionnelle). Un compte inconnu SHALL être rejeté en 422 lisible.

#### Scenario: Ancre un solde réel

- **WHEN** l'utilisateur enregistre "solde UBS Courant = 4 230,50 CHF au 12/11"
- **THEN** le snapshot est créé et rattaché au compte avec sa date

#### Scenario: Compte inconnu rejeté

- **WHEN** un snapshot est créé pour un identifiant de compte inexistant
- **THEN** la réponse est 422 lisible (pas de 500)

### Requirement: Clôture et suppression d'un compte

Un compte SHALL pouvoir être clos (statut `CLOSED` + date de clôture) sans suppression de données. La clôture (`POST /api/accounts/{id}/close`) SHALL être refusée en 409 tant que le compte porte des paiements en attente, des charges actives (sans date de fin ou de fin non échue), des transferts `ESTIMATED` (source ou cible), des revenus actifs ou des cartes actives réglées sur lui ; le message nomme ce qui bloque. Clore un compte déjà clos SHALL le renvoyer inchangé. Un compte clos SHALL refuser en 422 toute nouvelle charge, transaction ou revenu, tout déplacement d'une charge ou d'un revenu vers lui et l'auto-débit d'un paiement coché payé. La modification d'un compte SHALL refuser en 422 un changement de devise ou de type dès que le compte porte des transactions, relevés, transferts, charges ou revenus, un compte de règlement égal au compte lui-même et tout changement de statut ; `status` et `closedAt` ne SHALL être écrits que par la clôture. Un compte vierge SHALL pouvoir être supprimé définitivement ; dès qu'un enregistrement pointe sur lui (transactions, relevés, transferts entrants ou sortants, charges, revenus, cartes réglées sur lui, soldes de début de mois), la suppression SHALL être refusée en 409 avec l'invitation à le clôturer.

#### Scenario: Clôture d'un compte avec historique

- **WHEN** l'utilisateur clôture le compte BNP Joint (avec transactions, sans paiement en attente, charge active, transfert estimé, revenu actif ni carte active)
- **THEN** le compte passe au statut `CLOSED` avec une date de clôture et toutes ses données sont conservées

#### Scenario: Clôture refusée

- **WHEN** la clôture d'un compte ayant un paiement en attente est soumise
- **THEN** la réponse est 409, le message cite les paiements en attente et le compte reste actif

#### Scenario: Compte clos qui ne reçoit plus rien

- **WHEN** une charge est créée sur un compte `CLOSED`
- **THEN** la réponse est 422 et rien n'est écrit

#### Scenario: Devise gelée par l'historique

- **WHEN** la devise d'un compte ayant des transactions passe de CHF à EUR
- **THEN** la réponse est 422 et le compte est inchangé

#### Scenario: Suppression d'un compte vierge

- **WHEN** l'utilisateur supprime un compte créé par erreur, sans aucune donnée liée
- **THEN** le compte est supprimé définitivement

#### Scenario: Suppression refusée si données existantes

- **WHEN** l'utilisateur tente de supprimer un compte ayant des transactions, ou ayant reçu un transfert
- **THEN** la réponse est 409 et aucune donnée n'est effacée

### Requirement: Pagination de la liste des comptes

La liste des comptes SHALL limiter l'affichage initial aux 3 premiers comptes et proposer « afficher les autres » qui révèle le reste par paquets de 5 (geste mobile natif, pas une barre de pages web). Le filtre par membre et la navigation vers l'édition SHALL rester inchangés ; la pagination ne SHALL ni supprimer ni réordonner d'éléments.

#### Scenario: Quelques comptes

- **GIVEN** 2 comptes actifs
- **WHEN** la liste se charge
- **THEN** les 2 comptes sont affichés sans bouton « afficher les autres »

#### Scenario: Beaucoup de comptes

- **GIVEN** 6 comptes actifs
- **WHEN** la liste se charge
- **THEN** 3 comptes sont visibles et « afficher les autres » révèle les 3 suivants

### Requirement: Écart de relevé par compte

La carte d'un compte SHALL afficher l'écart entre son dernier relevé (snapshot, date la plus récente) et le solde calculé à la date de ce relevé (solde d'ouverture + transactions du compte dont le jour est ≤ le jour du relevé). Un compte sans relevé SHALL n'afficher aucun écart. L'écart est `relevé − calculé`, arrondi au centime ; un écart nul s'affiche « Relevé conforme ».

#### Scenario: Écart positif

- **GIVEN** un compte ouvert à 1000, une transaction −200, un relevé à 900 daté après la transaction
- **THEN** le solde calculé à la date du relevé est 800 et la carte affiche un écart de +100

#### Scenario: Transaction postérieure ignorée

- **GIVEN** une transaction datée après le jour du relevé
- **THEN** elle n'entre pas dans le solde calculé à la date du relevé

#### Scenario: Transaction le jour du relevé

- **GIVEN** une transaction datée le même jour que le relevé, à une heure quelconque
- **THEN** elle entre dans le solde calculé

#### Scenario: Plusieurs relevés

- **WHEN** un compte a deux relevés
- **THEN** seul le plus récent est comparé

#### Scenario: Relevé conforme

- **GIVEN** un relevé égal au solde calculé (à 0,005 près)
- **THEN** la carte affiche « Relevé conforme »

#### Scenario: Sans relevé

- **WHEN** un compte n'a aucun relevé
- **THEN** la carte n'affiche aucune ligne d'écart
