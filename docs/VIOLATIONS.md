# Gestion des infractions — Phase 2B

Module central de registre et de traitement des procès-verbaux routiers.

## Routes

| Route | Description |
| --- | --- |
| `/infractions` | Registre, recherche, filtres, pagination |
| `/infractions/nouvelle` | Saisie d'un procès-verbal en cinq sections |
| `/infractions/[id]` | Détail, acteurs, paiement simulé et historique |
| `/infractions/[id]/modifier` | Modification contrôlée des informations autorisées |

## Fichiers principaux

- Validation : `src/features/violations/violation.validation.ts`
- Service : `src/features/violations/violation.service.ts`
- Server Actions : `src/features/violations/violation.actions.ts`
- Références : `src/features/violations/violation-reference.ts`
- Formulaire de saisie : `src/features/violations/components/violation-registration-form.tsx`
- Formulaire d'édition : `src/features/violations/components/violation-edit-form.tsx`
- Actions de statut : `src/features/violations/components/violation-status-actions.tsx`
- Utilitaires de date locale : `src/lib/date-time.ts`

## Saisie d'une infraction

### Section A — Véhicule

- Recherche serveur dans la liste des véhicules enregistrés.
- Sélection par immatriculation, marque, modèle ou conducteur.
- Affichage de l'immatriculation, marque/modèle, type, couleur et conducteur.
- Le véhicule est revalidé en base lors de la soumission.
- Un identifiant inexistant est refusé.
- Le navigateur ne peut pas attribuer un autre conducteur : `driverId` est
  dérivé du véhicule côté serveur.

### Section B — Conducteur

- Récupéré automatiquement depuis le véhicule.
- Nom complet, permis et téléphone affichés.
- Aucun champ conducteur n'est soumis.

### Section C — Catégorie

- Seules les catégories actives sont chargées.
- Le tarif courant est affiché.
- Le montant n'est jamais un champ de formulaire.
- Le serveur relit la catégorie et son tarif au moment de l'enregistrement.

### Section D — Constat

- Date et heure locales (`Africa/Lubumbashi`), converties en UTC.
- Lieu obligatoire.
- Observations facultatives.
- Validation serveur : date valide, non future, heure valide, longueurs.
- Le doublon de soumission est empêché par une clé d'idempotence UUID
  générée côté serveur et unique en PostgreSQL.

### Section E — Vérification

- Récapitulatif complet : véhicule, conducteur, catégorie, date/heure, lieu,
  montant.
- Case de confirmation obligatoire.
- L'action serveur valide également la confirmation.
- Le bouton est désactivé pendant la soumission, mais l'idempotence serveur
  reste la protection réelle contre les doubles clics et reprises réseau.

## Référence et montant

- Référence générée côté serveur : `INF-AAAA-XXXXXXXXXX`.
- Suffixe aléatoire cryptographique de 10 caractères hexadécimaux.
- Contrainte PostgreSQL `UNIQUE` sur `referenceNumber` et retry en cas de
  collision.
- `fineAmountSnapshot` reçoit le `Decimal` courant de la catégorie.
- Aucune modification de tarif ultérieure ne change ce snapshot.

## Idempotence

- Colonne `Violation.idempotencyKey`, unique et nullable (les données
  historiques n'en ont pas).
- Une clé réutilisée par le même agent retourne l'infraction existante sans en
  créer une seconde.
- Une clé utilisée par un autre agent est refusée.
- L'audit et la création sont dans la même transaction.

## Cycle de vie des statuts

| Statut actuel | Transitions autorisées |
| --- | --- |
| `PENDING` | `DISPUTED`, `CANCELLED` |
| `DISPUTED` | `PENDING`, `CANCELLED` |
| `PAID` | aucune (paiement Phase 2C) |
| `CANCELLED` | aucune |

- L'enregistrement démarre toujours en `PENDING`.
- Aucune action de cette phase ne permet de passer à `PAID`.
- Annulation et contestation réservées aux administrateurs.
- Motif obligatoire et persisté (`cancellationReason`, `disputeReason`).
- Clôture d'une contestation avec note, retour à `PENDING`, audit.
- Aucune suppression d'infraction.

## Permissions

| Opération | ADMIN | OFFICER | DRIVER |
| --- | :---: | :---: | :---: |
| Lister et consulter les infractions administratives | ✓ | ✓ | |
| Enregistrer une infraction | ✓ | ✓ | |
| Modifier une infraction | ✓ | ✓ (ses propres infractions) | |
| Annuler une infraction | ✓ | | |
| Contester / clore une contestation | ✓ | | |
| Voir ses propres infractions | | | ✓ |

L'agent ne peut pas modifier l'infraction d'un autre agent. Le contrôle est
refait dans le service et dans l'action, pas seulement dans l'interface.

## Audit

Actions transactionnelles :

- `VIOLATION_CREATED`
- `VIOLATION_UPDATED`
- `VIOLATION_CANCELLED`
- `VIOLATION_DISPUTED`
- `VIOLATION_STATUS_CHANGED`

Le détail affiche l'historique chronologique avec l'acteur, la description et
l'horodatage.

## Filtres du registre

- Recherche : référence, nom du conducteur, permis, immatriculation.
- Catégorie.
- Statut.
- Agent verbalisateur.
- Date de début et date de fin (jours locaux, fin exclusive).
- Pagination serveur (10 par page).
- Empty states distincts selon présence de filtres.

## Intégrité de l'édition

Modifiable :

- date et heure ;
- lieu ;
- observations.

Immuable depuis l'édition :

- référence ;
- conducteur ;
- véhicule ;
- catégorie ;
- montant snapshot ;
- agent verbalisateur ;
- statut ;
- historique de paiement.

Les infractions `CANCELLED` et `PAID` ne sont plus éditables.

## Vérification manuelle

1. Se connecter en agent.
2. Enregistrer une infraction avec un véhicule existant et une catégorie active.
3. Vérifier la référence générée et le montant snapshot.
4. Modifier le lieu et vérifier que montant, véhicule et conducteur restent
   identiques.
5. Rechercher par référence, plaque, permis et nom.
6. Tester les filtres catégorie, statut, agent et plage de dates.
7. Se connecter en administrateur, contester l'infraction avec un motif, clore
   la contestation, puis l'annuler avec un motif.
8. Vérifier l'historique sur la fiche.
9. Se connecter en conducteur et vérifier l'impossibilité d'accéder au registre
   administratif.
10. Vérifier que le tableau de bord reflète le nombre réel d'infractions.

## Tests automatisés

Les tests couvrent notamment :

- enregistrement, référence serveur, snapshot ;
- idempotence et doublon ;
- véhicule inexistant, catégorie inactive ;
- relation véhicule-conducteur ;
- identité de l'agent issue de l'acteur ;
- refus d'accès conducteur ;
- transitions valides et refus de `PAID` ;
- autorisation d'annulation ;
- édition propriétaire et administrative ;
- rollback en cas d'échec d'audit ;
- échantillon de 2 000 références uniques.
