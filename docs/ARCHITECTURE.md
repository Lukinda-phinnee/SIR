# Architecture SIGSIR

## Vue d'ensemble

SIGSIR est une application Next.js unique (App Router) qui assure à la fois le
rendu de l'interface, les Server Actions et les routes API. Il n'existe pas de
backend Express/NestJS séparé.

```text
Navigateur
   │  cookies HttpOnly
   ▼
Next.js (proxy optimiste + layouts serveur)
   │
   ├── Server Components : pages des espaces ADMIN/OFFICER/DRIVER
   ├── Server Actions     : connexion, inscription, déconnexion
   ├── Route Handlers     : /api/auth/[...all], /api/health
   │
   ▼
Services métier (autorisation + agrégations)
   │
   ▼
Prisma 7 + adaptateur pg (pooled Neon)
   │
   ▼
PostgreSQL / Neon
```

## Organisation des dossiers

```text
src/
  app/
    (auth)/                 login, register, layout de marque
    (dashboard)/            espace ADMIN/OFFICER + modules
    (driver)/               espace conducteur
    (account)/              profil partagé
    api/auth/[...all]/      handler Better Auth
    api/health/             sonde base de données
    acces-refuse/           refus d'autorisation
    layout.tsx
    globals.css
  components/
    brand/                  identité SIGSIR
    layout/                 sidebar, topbar, shell, navigation
    shared/                 composants réutilisables métier
    ui/                     composants shadcn/ui
  features/
    auth/                   formulaires et Server Actions
    dashboard/              service d'agrégation et graphiques
    drivers/                portail conducteur + CRUD administratif conducteurs
    vehicles/               CRUD administratif véhicules
    violation-categories/   CRUD administratif catégories et tarifs
    violations/             saisie, registre, cycle de vie et audit des infractions
  lib/
    api/                    réponses API normalisées
    auth/                   Better Auth + garde d'accès serveur
    db/                     singleton Prisma et erreurs sûres
    permissions/            matrice de rôles centralisée
    validations/            schémas Zod
    action-errors.ts        traduction des erreurs en états de formulaire
    action-state.ts         type partagé des formulaires serveur
    audit.ts                audit best-effort et transactionnel
    pagination.ts           pagination et conservation des filtres
    format.ts               formats français (dates, euros)
    env.ts                  validation des secrets serveur
  types/
    domain.ts               types et libellés partagés
  generated/prisma/         client Prisma généré (ignoré par Git)
prisma/
  schema.prisma
  migrations/
  seed.ts
docs/
```

## Flux d'authentification

1. `POST /api/auth/sign-in/email` est traité par Better Auth.
2. Better Auth vérifie le mot de passe haché et crée une session en base.
3. Un cookie `sigsir.session_token` `HttpOnly`, `SameSite=Lax` (et `Secure` en
   production) est renvoyé.
4. `src/proxy.ts` effectue une vérification **optimiste** de la présence du
   cookie pour éviter de rendre une page protégée sans session.
5. Chaque layout, page protégée, Server Action et service refait une vérification
   serveur :
   - `auth.api.getSession()` valide la session en base ;
   - `prisma.user.findUnique()` relit le rôle et `isActive` ;
   - une session d'un compte désactivé est traitée comme invalide ;
   - `hasPermission()` applique la matrice de rôles.

Le proxy ne remplace jamais l'autorisation serveur.

## Autorisation centralisée

La matrice est définie dans `src/lib/permissions/index.ts`. Les permissions sont
des constantes typées, utilisées par la navigation, les pages et les actions.

| Capacité                              | ADMIN | OFFICER | DRIVER |
| ------------------------------------- | :---: | :-----: | :----: |
| Tableau de bord                       |  ✓    |   ✓     |        |
| Consulter les infractions             |  ✓    |   ✓     |        |
| Enregistrer une infraction            |  ✓    |   ✓     |        |
| Modifier une infraction               |  ✓    |   ✓ (la sienne) | |
| Annuler / contester une infraction    |  ✓    |         |        |
| Clore une contestation                |  ✓    |         |        |
| Consulter conducteurs / véhicules     |  ✓    |   ✓     |        |
| Créer / modifier conducteurs          |  ✓    |         |        |
| Créer / modifier véhicules            |  ✓    |         |        |
| Gérer catégories et tarifs            |  ✓    |         |        |
| Lire catégories                       |  ✓    |   ✓     |        |
| Consulter les amendes / paiements     |  ✓    |   ✓     |        |
| Enregistrer un paiement simulé        |  ✓    |   ✓     |        |
| Rembourser un paiement                |  ✓    |         |        |
| Rapports                              |  ✓    |   ✓     |        |
| Utilisateurs, journal, paramètres     |  ✓    |         |        |
| Espace conducteur personnel           |       |         |   ✓    |
| Ses propres infractions / paiements   |       |         |   ✓    |

Principes :

- le rôle vient de la base, jamais d'un champ de formulaire ;
- le montant de l'amende, le statut de paiement et l'identité ne sont jamais
  acceptés depuis le client ;
- un conducteur est filtré par `driverId` **et** `userId` ;
- `assertPermission()` lève `AuthorizationError` dans les actions, tandis que
  `requirePagePermission()` redirige vers `/acces-refuse` pour les pages.

## Accès aux données

- `src/lib/db/prisma.ts` est le seul point d'instanciation du client Prisma.
  Il utilise un singleton global en développement pour survivre au hot reload.
- L'URL d'exécution est `DATABASE_URL` (pooled Neon).
- Les commandes Prisma CLI utilisent `DIRECT_URL` ou, à défaut,
  `DATABASE_URL_UNPOOLED` via `prisma.config.ts`.
- Aucun module Prisma n'est importé par un composant client.
- Les erreurs Prisma sont traduites en messages sûrs par
  `src/lib/db/errors.ts`.
- Les agrégations du tableau de bord sont dans
  `src/features/dashboard/dashboard.service.ts`, pas dans la page.
- Les services Phase 2A (`violation-categories`, `drivers`, `vehicles`) portent
  les règles métier, les contrôles de permission et les transactions.
- Le service Phase 2B (`features/violations`) détient la génération de
  références, l'idempotence, le snapshot tarifaire, les transitions de statut et
  l'audit transactionnel.
- Le service Phase 2C (`features/payments`) détient le calcul du solde en
  `Decimal`, le verrou `FOR UPDATE`, l'idempotence, les remboursements et l'audit
  transactionnel.
- Le service Phase 2D (`features/users`) détient la création de compte compatible
  Better Auth (hash dans `Account`), la mise à jour d'identité/rôle, l'activation
  et les garde-fous d'auto-modification.
- Les mutations métier et leur audit utilisent
  `recordActivityInTransaction()` : si l'audit échoue, la mutation est annulée.

## Server Actions et validation

| Action                 | Fichier                                         | Contrôles                     |
| ---------------------- | ----------------------------------------------- | ----------------------------- |
| Connexion              | `features/auth/actions/login.ts`                | Zod, compte actif, Better Auth |
| Inscription conducteur | `features/auth/actions/register.ts`             | Zod, doublons, compensation   |
| Déconnexion            | `features/auth/actions/logout.ts`               | Session, audit                |
| Catégories             | `features/violation-categories/category.actions.ts` | Zod, ADMIN, transaction + audit |
| Conducteurs            | `features/drivers/driver.actions.ts`            | Zod, ADMIN, liaison, audit    |
| Véhicules              | `features/vehicles/vehicle.actions.ts`          | Zod, ADMIN, conducteur valide, audit |
| Infractions            | `features/violations/violation.actions.ts`      | Zod, agent session, idempotence, audit transactionnel |
| Paiements              | `features/payments/payment.actions.ts`          | Zod, ADMIN/OFFICER, verrou transactionnel, idempotence, audit |
| Utilisateurs           | `features/users/user.actions.ts`                | Zod, ADMIN, anti-auto-désactivation, audit transactionnel |

Toutes les entrées sont validées par Zod. Le rôle n'est jamais transmis lors de
l'inscription : le schéma Prisma applique `DRIVER` et Better Auth interdit le
champ (`input: false`). Les actions Phase 2A/2B vérifient l'identité, la
permission et l'existence des relations côté serveur avant toute écriture.

## Modules Phase 2A à 2D

Les routes et services sont détaillés dans [MODULES.md](MODULES.md),
[VIOLATIONS.md](VIOLATIONS.md) et [PAYMENTS.md](PAYMENTS.md).

| Module | Routes | Service |
| --- | --- | --- |
| Infractions | `/infractions`, `/nouvelle`, `/[id]`, `/[id]/modifier` | `features/violations/violation.service.ts` |
| Catégories | `/types-infractions`, `/nouvelle`, `/[id]`, `/[id]/modifier` | `features/violation-categories/category.service.ts` |
| Conducteurs | `/conducteurs`, `/nouveau`, `/[id]`, `/[id]/modifier` | `features/drivers/driver.service.ts` |
| Véhicules | `/vehicules`, `/nouveau`, `/[id]`, `/[id]/modifier` | `features/vehicles/vehicle.service.ts` |
| Paiements | `/paiements`, `/nouveau`, `/[id]`, `/[id]/recu` | `features/payments/payment.service.ts` |
| Utilisateurs | `/utilisateurs`, `/nouveau`, `/[id]` | `features/users/user.service.ts` |

Les listes utilisent des filtres d'URL et une pagination serveur commune
(`src/lib/pagination.ts`). Les formulaires sont des composants client utilisant
`useActionState` ; toute la validation et toute la persistance restent serveur.

## Cycle de vie des infractions

- Enregistrement initial : `PENDING`.
- `PENDING` → `DISPUTED` ou `CANCELLED`.
- `DISPUTED` → `PENDING` (clôture) ou `CANCELLED`.
- `PAID` ne peut être atteint que par le service de paiement, lorsque le solde
  calculé atteint zéro. Aucune action ne permet de le forcer.
- Un remboursement total d'un paiement sur un PV `PAID` le repasse à `PENDING`.
- Aucune suppression d'infraction.
- La référence, le tarif snapshot, le véhicule, le conducteur, la catégorie,
  l'agent et le statut sont immuables via l'édition ordinaire.
- L'idempotence repose sur `Violation.idempotencyKey` et une contrainte unique.

## Interface et design

Le design s'appuie sur le système fourni dans
`stitch_sigsir_traffic_violation_system/sigsir_design_system.md` :

- Inter + Source Code Pro ;
- fond `#F5F7FB`, surfaces blanches, bordures `#E2E8F0` ;
- accent unique `#2563EB`, couleurs sémantiques réservées aux statuts ;
- cartes arrondies, ombres très légères, chiffres tabulaires ;
- sidebar de 240 px repliable à 72 px, header de 64 px ;
- navigation mobile sous forme de tiroir.

La coquille est un composant client (`AppShell`) pour l'état de repli et le
tiroir mobile. Les données de rôle et de session restent fournies par le layout
serveur. Les définitions d'icônes de navigation ne traversent pas la frontière
serveur/client comme props : elles sont résolues côté client.

## API

- `/api/auth/[...all]` : handler Better Auth.
- `/api/health` : vérifie `SELECT 1` et renvoie un JSON sans secret.
  Réponse d'erreur normalisée `{ error: { code, message } }`.
- Les autres opérations passent par des Server Actions.

## Décisions notables

1. **Better Auth plutôt qu'une authentification maison** pour bénéficier d'une
   gestion de sessions, de hachage et de protections éprouvés.
2. **Le hash du mot de passe est dans `Account.password`**, conformément au
   modèle Better Auth, et non dupliqué dans `User`. Voir
   [DATABASE.md](DATABASE.md).
3. **Prisma 7 uniquement** : `prisma.config.ts`, générateur `prisma-client`,
   adaptateur `@prisma/adapter-pg`. Pas de mélange avec les conventions Prisma 6.
4. **Cache Components désactivé** pour cette phase : les pages dépendent de la
   session et doivent rester dynamiques sans complexité de streaming de session.
5. **Aucun faux résultats** : si la base est indisponible, un état d'erreur est
   rendu. Les modules non implémentés affichent une page d'attente explicite.

## Évolutions prévues

- Phase 2C livrée : paiements simulés, soldes, `PAID` dérivé, reçus, remboursements
  administrateur, tableau de bord et tests de concurrence.
- Phase 2D livrée : registre des comptes, création compatible Better Auth,
  édition identité/rôle, activation/désactivation et audit, réservés aux ADMIN.
- Phase suivante : journal consultable, rapports et paramètres.
- Phase 3 : export PDF/CSV, notifications opérationnelles, extension des tests E2E.
- Déploiement : la branche Neon `production` est la base de développement du
  projet (aucune donnée réelle) et a reçu toute la chaîne 2A/2B/2C. La Phase 2D
  ne nécessite aucune migration. Aucun environnement de production réel n'est
  déployé à ce stade.
