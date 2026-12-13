# Base de données SIGSIR

## Statut

- SGBD : PostgreSQL 18 sur Neon.
- Base de développement active : branche Neon nommée `production`
  (`br-restless-rice-bht1iw9j`, région `aws-eu-central-1`). Ce nom est
  historique : la branche ne contient aucune donnée réelle et sert uniquement
  au développement de SIGSIR.
- Branche secondaire : `dev-phase-2a`
  (`br-restless-mountain-bh55njor`), utilisée pour les campagnes E2E.
- ORM : Prisma ORM 7.10.1, générateur `prisma-client`, adaptateur `pg`.
- Migrations :
  1. `20261212154128_init` — schéma initial.
  2. `20261212162121_add_driver_identity_names` — prénoms/noms conducteur.
  3. `20261213110000_add_violation_idempotency_and_status_reasons` — clé
     d'idempotence, motifs d'annulation/contestation et index agent/date.
  4. `20261213130000_add_payment_management` — paiements multiples,
     remboursements, idempotence et agent enregistreur.
- Les quatre migrations sont appliquées sur `production`, `dev-phase-2a` et sur
  la base de test locale isolée.
- Seed exécuté sur `production` : 4 utilisateurs, 4 conducteurs, 5 véhicules,
  15 infractions, 8 paiements fictifs. Les campagnes E2E ajoutent des paiements
  simulés supplémentaires, identifiables par leurs notes.

Le schéma est validé par `npx prisma validate` et le client est généré dans
`src/generated/prisma` (répertoire ignoré par Git).

## Fichiers

```text
prisma.config.ts          URL directe pour la CLI + commande de seed
prisma/schema.prisma      modèles, enums, relations, index
prisma/migrations/        historique SQL versionné
prisma/seed.ts            données fictives idempotentes
```

## Modèle relationnel

```text
User 1──0..1 Driver 1──* Vehicle 1──* Violation *──1 ViolationCategory
  │                │                     │
  │                └─────────────────────┘
  │                                      │
  ├──* Session                           └──* Payment
  ├──* Account
  ├──* ActivityLog
  └──* Violation (officerId)

User 1──0..1 Driver : compte portail facultatif
Driver 1──* Vehicle : véhicules rattachés
Driver 1──* Violation : historique
Vehicle 1──* Violation : véhicule verbalisé
ViolationCategory 1──* Violation : catégorie
User (OFFICER) 1──* Violation : agent verbalisateur
Violation 1──* Payment : paiements simulés (total ou partiels)
Payment 1──0..1 PaymentRefund : remboursement total auditable
User 1──* Payment : agent ayant enregistré
User 1──* ActivityLog : audit
```

## Tables métier

### User

Compte applicatif et identité.

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | text | PK, cuid |
| `name` | text | nom complet Better Auth |
| `firstName`, `lastName` | text | champs SIGSIR |
| `email` | text | unique, minuscules |
| `emailVerified` | boolean | Better Auth |
| `image` | text | optionnel |
| `role` | enum `Role` | `ADMIN`, `OFFICER`, `DRIVER` ; défaut `DRIVER` |
| `isActive` | boolean | défaut `true` |
| `createdAt`, `updatedAt` | timestamptz(3) | UTC |

Index : `role`, `isActive`.

**Mot de passe** : Better Auth stocke le hash dans `Account.password` (colonne
`password` de la table `Account`, unique par fournisseur `credential`). Le champ
`User.passwordHash` du cahier des charges n'est donc **pas dupliqué** dans
`User` : un doublon créerait deux sources de vérité pour un secret. Aucun hash
n'est jamais exposé au client ni journalisé.

### Driver

Dossier conducteur, éventuellement rattaché à un compte portail.

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | text | PK |
| `userId` | text | unique, FK `User`, `ON DELETE SET NULL` |
| `firstName` | text | optionnel — utilisé sans compte ou pour la recherche |
| `lastName` | text | optionnel — utilisé sans compte ou pour la recherche |
| `driverLicenseNumber` | text | unique |
| `phone` | text | requis |
| `address` | text | optionnel |
| `dateOfBirth` | date | optionnel (prototype) |
| `createdAt`, `updatedAt` | timestamptz(3) | UTC |

Un conducteur peut exister sans compte (créé par un agent). Un compte ne peut
être relié qu'à un seul dossier conducteur.

Les noms sont affichés depuis le compte lié lorsqu'il existe ; sinon depuis
`Driver.firstName` et `Driver.lastName`. Les deux champs sont nullables pour
préserver les dossiers historiques créés avant la migration Phase 2A. Le seed
les renseigne pour les données de démonstration. Index : `(lastName, firstName)`
et `userId`.

### Vehicle

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | text | PK |
| `registrationNumber` | text | unique |
| `make`, `model`, `color` | text | requis |
| `vehicleType` | enum `VehicleType` | défaut `CAR` |
| `driverId` | text | FK `Driver`, `ON DELETE RESTRICT` |
| `createdAt`, `updatedAt` | timestamptz(3) | UTC |

Index : `driverId`, `vehicleType`.

### ViolationCategory

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | text | PK |
| `name` | text | unique |
| `description` | text | optionnel |
| `fineAmount` | `Decimal(12,2)` | positif, tarif courant |
| `isActive` | boolean | défaut `true` |
| `createdAt`, `updatedAt` | timestamptz(3) | UTC |

Les catégories ne sont pas supprimées si elles sont utilisées : elles peuvent
être désactivées (`isActive = false`), ce qui préserve l'historique.

### Violation

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | text | PK |
| `referenceNumber` | text | unique, générée serveur |
| `idempotencyKey` | text | unique, nullable, UUID côté formulaire |
| `driverId`, `vehicleId`, `categoryId`, `officerId` | text | FK `RESTRICT` |
| `violationDate` | timestamptz(3) | date et heure du constat, UTC |
| `location` | text | requis |
| `description` | text | optionnel |
| `fineAmountSnapshot` | `Decimal(12,2)` | tarif figé au moment du constat |
| `status` | enum `ViolationStatus` | défaut `PENDING` |
| `cancellationReason` | text | optionnel, requis par l'action d'annulation |
| `disputeReason` | text | optionnel, requis par l'action de contestation |
| `createdAt`, `updatedAt` | timestamptz(3) | UTC |

Index : chaque FK, `(officerId, violationDate)`, `violationDate`, et
`(status, violationDate)` pour les tableaux de bord et filtres. L'index unique
`referenceNumber` et l'index unique `idempotencyKey` protègent respectivement
l'unicité des PV et la prévention de doublons.

**Invariant central** : `fineAmountSnapshot` est copié depuis la catégorie lors
de l'enregistrement. Modifier `ViolationCategory.fineAmount` ne modifie jamais
les infractions passées. Un test d'intégration le vérifie.

### Cycle de vie des statuts

| Statut | Transitions |
| --- | --- |
| `PENDING` | `DISPUTED`, `CANCELLED` |
| `DISPUTED` | `PENDING`, `CANCELLED` |
| `PAID` | `PENDING` (remboursement total uniquement) |
| `CANCELLED` | aucune |

`PAID` est écrit exclusivement par la transaction de paiement, lorsque le solde
calculé atteint zéro. Aucune Server Action ne permet de forcer ce statut :
`ALLOWED_VIOLATION_TRANSITIONS.PAID` est vide. Un remboursement total d'un
paiement sur un PV `PAID` le repasse à `PENDING`.

### Payment

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | text | PK |
| `violationId` | text | FK `RESTRICT`, index `(violationId, status)` |
| `paymentReference` | text | unique, générée serveur (`PAY-…`) |
| `amount` | `Decimal(12,2)` | strictement positif |
| `paymentMethod` | enum `PaymentMethod` | espèces, virement, mobile money, carte |
| `status` | enum `PaymentStatus` | défaut `COMPLETED` ; `PENDING`, `FAILED`, `REFUNDED` |
| `paymentDate` | timestamptz(3) | date simulée |
| `recordedById` | text | FK `User` `RESTRICT`, agent authentifié |
| `notes` | text | optionnel |
| `idempotencyKey` | text | unique, nullable |
| `createdAt`, `updatedAt` | timestamptz(3) | UTC |

Relation 1–**N** : une infraction peut recevoir plusieurs paiements partiels.
Le solde est calculé en additionnant les paiements `COMPLETED`, jamais stocké
comme vérité parallèle. Aucun paiement réel n'est traité.

### PaymentRefund

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | text | PK |
| `paymentId` | text | unique, FK `Payment` `RESTRICT` |
| `refundReference` | text | unique (`REF-…`) |
| `amount` | `Decimal(12,2)` | égal au montant du paiement |
| `reason` | text | requis |
| `refundedById` | text | FK `User`, administrateur |
| `idempotencyKey` | text | unique, nullable |
| `createdAt` | timestamptz(3) | UTC |

Le paiement d'origine n'est jamais supprimé. Le remboursement est total et
unique ; le statut du paiement passe à `REFUNDED` et le solde du PV est
recalculé dans la même transaction.

### ActivityLog

| Champ | Type | Contraintes |
| --- | --- | --- |
| `id` | text | PK |
| `userId` | text | FK `User`, `ON DELETE SET NULL` |
| `action` | text | ex. `AUTH_LOGIN`, `PAYMENT_RECORDED` |
| `entityType` | text | type d'entité auditée |
| `entityId` | text | identifiant logique, sans FK |
| `description` | text | message lisible |
| `createdAt` | timestamptz(3) | UTC |

Index : `userId`, `createdAt`, `(entityType, entityId)`. L'absence de FK sur
`entityId` est volontaire : une trace d'audit doit survivre à la suppression de
l'objet concerné.

Les actions des modules Phase 2A écrivent l'audit dans la même transaction que
la mutation métier. Si l'écriture d'audit échoue, la mutation est annulée.

## Tables Better Auth

- `Session` : `token` unique, `expiresAt`, adresses IP/user-agent, FK utilisateur
  en cascade.
- `Account` : comptes de fournisseur, dont `credential` ; hash de mot de passe,
  contrainte unique `(providerId, accountId)`, FK utilisateur en cascade.
- `Verification` : jetons de vérification, index `identifier`.
- `User` contient les champs additionnels Better Auth (`firstName`, `lastName`,
  `role`, `isActive`).

## Types monétaires

- Tous les montants utilisent `Decimal(12,2)`, jamais `Float`/`Double`.
- Les montants sont convertis en chaînes (`toFixed(2)`) avant de traverser la
  frontière serveur/client, puis formatés en euros avec `Intl.NumberFormat`.
- Devise du prototype : EUR, conformément au design approuvé.

## Horodatages

- Toutes les colonnes temporelles sont `timestamptz(3)` : PostgreSQL stocke un
  instant UTC.
- L'affichage utilise `Africa/Lubumbashi` et le français via `src/lib/format.ts`.
- Les dates de naissance utilisent `date` (sans heure).

## Politiques de suppression

| Relation | Comportement |
| --- | --- |
| `Session`/`Account` → `User` | CASCADE (cycle de vie du compte) |
| `Driver.userId` → `User` | SET NULL (conserver le dossier) |
| `Vehicle` → `Driver` | RESTRICT (préserver l'historique) |
| `Violation` → `Driver`, `Vehicle`, `Category`, `Officer` | RESTRICT |
| `Payment` → `Violation` | RESTRICT |
| `Payment` → `User` (`recordedById`) | RESTRICT |
| `PaymentRefund` → `Payment` | RESTRICT |
| `ActivityLog.userId` → `User` | SET NULL |

Aucune suppression en cascadée destructive ne peut effacer un historique
d'infraction ou de paiement.

## Index et performances

Le tableau de bord agrège par statut, catégorie et période. Les index couvrent
les FK, les statuts, les dates et les recherches uniques. Pour un volume réel
de plusieurs millions de lignes, prévoir :

- index partiels sur les infractions `PENDING` ;
- index de recherche trigram sur plaques/références ;
- agrégations SQL par mois pour éviter de charger les lignes en mémoire.

Le service de Phase 1 charge les six derniers mois en mémoire ; c'est adapté au
volume d'un prototype éducatif, pas à des millions de lignes.

## Migration et seed

- Workflow normal : `npm run db:migrate` en développement local,
  `npm run db:migrate:deploy` sur la branche Neon de développement
  (`production`).
- `prisma db push` n'est pas le workflow retenu.
- `prisma.config.ts` utilise `DIRECT_URL` ou, à défaut,
  `DATABASE_URL_UNPOOLED` pour les migrations.
- Migrations Phase 2C :
  - `20261213130000_add_payment_management` : passage de Payment en 1–N,
    colonnes `recordedById`, `notes`, `idempotencyKey`, `updatedAt`, table
    `PaymentRefund`, index et contraintes uniques. Les lignes existantes sont
    backfillées (`recordedById = Violation.officerId`) avant le NOT NULL.
- La chaîne 2A/2B/2C a été appliquée à la branche Neon de développement
  nommée `production`, à `dev-phase-2a` et à la base locale d'intégration.
  Aucun environnement de production réel n'existe pour ce projet éducatif.
- La Phase 2D (gestion des utilisateurs) ne modifie pas le schéma : elle réutilise
  `User`, `Account` et `ActivityLog`. Aucune migration supplémentaire n'est donc
  nécessaire.
- Le seed est idempotent (upserts) et refuse de s'exécuter lorsque
  `NODE_ENV=production`, sauf flag explicite.
- Comptes et données fictifs uniquement.
