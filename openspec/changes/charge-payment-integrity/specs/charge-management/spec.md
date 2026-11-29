## MODIFIED Requirements

### Requirement: Modifier le calendrier d'une charge

La modification d'une charge touchant son calendrier SHALL remplacer les futures échéances `PENDING` non rapprochées dans une même transaction, SANS recréer une période déjà couverte par une échéance `PAID` ou rapprochée (un mois pour les charges mensuelles et les versements ; un jour pour les autres fréquences). La charge fusionnée avec la modification SHALL respecter les règles de calendrier : fréquence pour les récurrentes, date de fin pour `TEMPORARY`, nombre de versements pour `INSTALLMENT`, jour de prélèvement mensuel seulement, date de fin non antérieure à la date de début ; sinon 422.

#### Scenario: Montant modifié après paiement du mois
- **GIVEN** une charge mensuelle dont l'échéance du mois courant est `PAID`
- **WHEN** son montant est modifié
- **THEN** aucune nouvelle échéance n'est créée pour le mois courant

#### Scenario: Date de fin retirée d'une charge temporaire
- **WHEN** une modification vide la date de fin d'une charge `TEMPORARY`
- **THEN** la réponse est 422 et rien n'est modifié

### Requirement: Lister et supprimer des charges

`DELETE /api/charges/{id}` SHALL répondre 409 quand une échéance de la charge est `PAID` ou liée à une transaction ; l'historique n'est jamais effacé, l'arrêt se fait par une date de fin. Sinon la suppression SHALL retirer la charge, ses échéances et leurs débits automatiques en une transaction. Le texte de confirmation SHALL ne pas promettre de conserver l'historique.

#### Scenario: Charge avec échéance payée
- **WHEN** `DELETE /api/charges/{id}` est appelé pour une charge ayant une échéance `PAID`
- **THEN** la réponse est 409 et la charge et ses échéances restent
