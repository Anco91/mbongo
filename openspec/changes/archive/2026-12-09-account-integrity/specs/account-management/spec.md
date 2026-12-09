## ADDED Requirements

### Requirement: Clôturer un compte

L'API SHALL exposer `POST /api/accounts/{id}/close`. La clôture SHALL être refusée en 409 tant que le compte porte des paiements en attente, des charges actives (sans date de fin ou de fin non échue), des transferts `ESTIMATED` (en source ou en cible), des revenus actifs ou des cartes actives réglées sur lui ; le message nomme ce qui bloque. Clore un compte déjà clos SHALL le renvoyer inchangé. Un identifiant inconnu SHALL donner 404.

#### Scenario: Clôture d'un compte libre

- **GIVEN** un compte sans paiement en attente, charge active, transfert estimé, revenu actif ni carte active
- **WHEN** l'utilisateur le clôt
- **THEN** son statut est `CLOSED` et `closedAt` est renseigné

#### Scenario: Clôture refusée

- **GIVEN** un compte avec un paiement en attente
- **WHEN** la clôture est soumise
- **THEN** la réponse est 409, le message cite les paiements en attente et le compte reste actif

### Requirement: Un compte clos ne reçoit plus rien

L'API SHALL refuser en 422 de créer une charge, une transaction ou un revenu sur un compte clos, de déplacer une charge ou un revenu vers un compte clos, et de comptabiliser sur un compte clos l'auto-débit d'un paiement coché payé.

#### Scenario: Charge sur compte clos

- **GIVEN** un compte `CLOSED`
- **WHEN** une charge est créée sur ce compte
- **THEN** la réponse est 422 et rien n'est écrit

## MODIFIED Requirements

### Requirement: Modifier un compte

La modification d'un compte SHALL refuser en 422 : un changement de devise ou de type lorsque le compte porte des transactions, relevés, transferts, charges ou revenus ; un compte de règlement égal au compte lui-même ; tout changement de statut. `status` et `closedAt` ne SHALL jamais être écrits par la modification : seule la clôture les change.

#### Scenario: Devise gelée par l'historique

- **GIVEN** un compte CHF avec des transactions
- **WHEN** sa devise passe à EUR
- **THEN** la réponse est 422 et le compte est inchangé

#### Scenario: Carte réglée sur elle-même

- **GIVEN** une carte de crédit
- **WHEN** son compte de règlement est elle-même
- **THEN** la réponse est 422

### Requirement: Supprimer un compte

`DELETE /api/accounts/{id}` SHALL être refusé en 409 dès qu'un enregistrement pointe sur le compte (transactions, relevés, transferts entrants ou sortants, charges, revenus, cartes réglées sur lui, soldes de début de mois) ; le message invite à clôturer. Un compte vierge SHALL être supprimé.

#### Scenario: Compte cible d'un transfert

- **GIVEN** un compte qui a reçu un transfert
- **WHEN** sa suppression est demandée
- **THEN** la réponse est 409 et le compte existe encore
