## MODIFIED Requirements

### Requirement: Clore un transfert

L'API SHALL exposer `POST /api/transfers/{id}/close`. Le statut passe à `CLOSED` depuis `COMPLETED` seulement : un transfert `ESTIMATED` (débit sans crédit) SHALL être refusé en 409, il se finalise d'abord. Aucune transaction ne SHALL être créée, modifiée ni supprimée. Clore un transfert déjà clos SHALL renvoyer le transfert sans écriture. Un identifiant inconnu SHALL donner 404. L'UI SHALL n'afficher « Clore » que pour un transfert finalisé.

#### Scenario: Clore un transfert réalisé

- **GIVEN** un transfert `COMPLETED`
- **WHEN** l'utilisateur le clôt
- **THEN** son statut est `CLOSED` et ses transactions sont inchangées

#### Scenario: Clore un envoi non finalisé

- **GIVEN** un transfert `ESTIMATED`
- **WHEN** la clôture est soumise
- **THEN** la réponse est 409 et le statut reste `ESTIMATED`

#### Scenario: Clore deux fois

- **GIVEN** un transfert `CLOSED`
- **WHEN** la clôture est soumise de nouveau
- **THEN** le transfert est renvoyé inchangé, sans écriture

### Requirement: Finaliser un transfert en phase réalisé

L'API SHALL exposer `PATCH /api/transfers/{id}` (montant EUR réellement crédité, date de réception). Le statut passe à `COMPLETED`, le taux effectif réel et les frais totaux SHALL être calculés et persistés, et une transaction de crédit SHALL être créée sur le compte cible. Un transfert déjà complété ou clos (`CLOSED`) SHALL être refusé en 409. Le statut `ESTIMATED` SHALL être réservé dans la transaction de base de données : deux soumissions simultanées ne créent qu'une jambe cible, la seconde reçoit 409. Un compte cible clos SHALL être refusé en 422.

#### Scenario: Phase 2 réussie

- **WHEN** l'utilisateur enregistre 1 403,60 EUR crédités pour un transfert de 1 500 CHF estimé à 1 595,10 EUR
- **THEN** le transfert passe à `COMPLETED`, le taux effectif et les frais (~7 EUR) sont enregistrés, et le compte cible reçoit une transaction de +1 403,60 EUR

#### Scenario: Transfert déjà complété

- **WHEN** la finalisation est soumise sur un transfert déjà `COMPLETED`
- **THEN** la réponse est 409 et aucune transaction supplémentaire n'est créée

#### Scenario: Double soumission simultanée

- **GIVEN** un transfert `ESTIMATED`
- **WHEN** deux finalisations arrivent en même temps
- **THEN** une seule réussit ; l'autre répond 409 et le transfert n'a qu'une jambe cible

#### Scenario: Compte cible clos

- **WHEN** la finalisation est soumise alors que le compte cible est clos
- **THEN** la réponse est 422 et aucune transaction n'est créée

#### Scenario: Transfert clos

- **WHEN** la finalisation est soumise sur un transfert `CLOSED`
- **THEN** la réponse est 409 et aucune transaction n'est créée

## ADDED Requirements

### Requirement: Jambes de transfert protégées

Seul le service des transferts SHALL créer des jambes. L'API des transactions SHALL refuser (422) un `transferId` ou un `transferRole` saisi à la main, à la création comme à la modification, et SHALL refuser (422) de changer le compte ou le montant d'une jambe de transfert. Une valeur identique à la valeur enregistrée n'est pas un changement. La note et la catégorie d'une jambe restent modifiables.

#### Scenario: Lien forgé à la création

- **WHEN** une transaction est créée avec un `transferId`
- **THEN** la réponse est 422 et rien n'est écrit

#### Scenario: Montant d'une jambe modifié

- **GIVEN** la jambe source d'un transfert
- **WHEN** son montant ou son compte est modifié
- **THEN** la réponse est 422 et la jambe est inchangée

#### Scenario: Note d'une jambe

- **WHEN** la note d'une jambe est modifiée
- **THEN** la modification est acceptée

### Requirement: Soldes rafraîchis après un transfert

Après la création, la finalisation ou la clôture d'un transfert, l'UI SHALL rafraîchir les comptes et les transactions (dont dépendent les soldes et le tableau de bord), sans attendre l'expiration du cache.

#### Scenario: Solde à jour

- **WHEN** l'utilisateur crée un transfert
- **THEN** les soldes des comptes affichés reflètent aussitôt la jambe de débit
