## ADDED Requirements

### Requirement: Statut d'une échéance rapprochée

Une échéance rapprochée à une transaction réelle SHALL refuser tout statut autre que `PAID` (422) tant qu'elle n'est pas déliée. Un débit automatique n'est pas concerné : il suit le statut.

#### Scenario: Retour à PENDING d'une échéance rapprochée
- **WHEN** une échéance rapprochée à une transaction réelle est passée à `PENDING`
- **THEN** la réponse est 422 et l'échéance reste `PAID` et liée
