# SIGSIR

**Système Intelligent de Gestion et de Suivi des Infractions Routières**

Prototype éducatif full-stack de gestion des infractions routières, des conducteurs,
des véhicules, des amendes et des paiements simulés.

> **Prototype scolaire.** SIGSIR n'est connecté à aucun service gouvernemental et
> ne traite aucun paiement réel. Toutes les données de démonstration sont fictives.

![Tableau de bord SIGSIR](docs/screenshots/06-neon-dashboard.png)

## État du projet — Phase 1 + Phase 2A + Phase 2B + Phase 2C + Phase 2D

La fondation et les cinq modules opérationnels sont implémentés :

- Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4.
- Composants shadcn/ui (Radix), icônes Lucide.
- PostgreSQL / Prisma 7 avec adaptateur `pg`, schémas normalisés et migrations versionnées.
- Authentification Better Auth : mots de passe hachés, sessions en base, cookies
  `HttpOnly`, activation/désactivation de compte.
- Autorisations centralisées par rôle, contrôlées côté serveur.
- Coquille applicative responsive inspirée du design Google Stitch fourni :
  sidebar repliable, fil d'Ariane, recherche, notifications, menu profil.
- Tableau de bord alimenté exclusivement par des agrégations Prisma.
- Espace conducteur strictement cloisonné.
- **Phase 2A — CRUD réels, recherche, filtres, pagination et audit :**
  - Types d'infractions : création, modification, activation/désactivation,
    suppression sécurisée et consultation des infractions liées.
  - Conducteurs : registre, recherche, filtres, création/modification,
    rattachement à un compte portail, véhicules, infractions et impayés.
  - Véhicules : registre, recherche, filtres, création/modification,
    conducteur associé et historique d'infractions.
- **Phase 2B — Gestion centralisée des infractions :**
  - Registre filtrable et paginé avec recherche multi-critères.
  - Formulaire de saisie en cinq sections avec recherche de véhicule,
    conducteur automatique, tarif serveur et récapitulatif de confirmation.
  - Références uniques générées côté serveur et clé d'idempotence.
  - Snapshot du tarif en `Decimal`, indépendant des futures modifications de
    catégorie.
  - Cycle de vie contrôlé : contestation, clôture de litige et annulation
    avec motifs et audit transactionnel.
  - Édition limitée aux données non historiques, avec contrôle de propriété
    pour les agents.
- **Phase 2C — Paiements simulés :**
  - Relation 1–N entre infraction et paiements : paiements partiels, historique
    préservé, aucun enregistrement réécrit.
  - Registre filtrable et paginé, recherche PV/paiement/conducteur, détail
    comptable, reçu imprimable et export PDF navigateur.
  - Solde calculé côté serveur en `Decimal`, plafonnement au restant dû,
    `PAID` dérivé du solde et jamais forcé par l'interface.
  - Transaction PostgreSQL avec verrou `FOR UPDATE`, clé d'idempotence unique
    et références `PAY-…` générées serveur.
  - Remboursements totaux réservés aux administrateurs, avec motif et
    enregistrement `PaymentRefund` distinct.
  - Audit transactionnel `PAYMENT_CREATED`, `PAYMENT_REFUNDED` et transitions
    automatiques de statut.
  - Tableau de bord : encaissements, restant dû, paiements réussis, PV
    partiellement payés, taux de recouvrement et derniers paiements.
- **Phase 2D — Gestion des utilisateurs :**
  - Registre des comptes avec recherche nom/e-mail, rôle, statut et pagination.
  - Création ADMIN/OFFICER/DRIVER via Better Auth (hachage dans `Account`, aucun
    mot de passe stocké dans `User`).
  - Édition de l'identité et du rôle, activation/désactivation avec révocation
    des sessions et conservation des données métier.
  - Garde-fous : un administrateur ne peut ni se désactiver ni retirer son propre
    rôle ADMIN ; aucune suppression de compte.
  - Audit transactionnel `USER_CREATED`, `USER_UPDATED`, `USER_ROLE_CHANGED`,
    `USER_ACTIVATED`, `USER_DEACTIVATED`.
- Projet Neon provisionné (`neon.ts`). Les Phases 2A, 2B et 2C sont appliquées
  sur la base de développement du projet, la branche Neon nommée `production`.
  La Phase 2D ne nécessite aucune migration. Ce nom est historique : cette
  branche ne contient aucune donnée réelle et sert uniquement au développement
  de SIGSIR.

**Non inclus dans cette phase** : paiements réels, remboursements partiels,
réinitialisation de mot de passe, invitations par e-mail, MFA, personnalisation
avancée des permissions, rapports avancés, journal consultable et paramètres.
Voir [les points ouverts](#points-ouverts).

## Stack

| Composant       | Version choisie       |
| --------------- | --------------------- |
| Next.js         | 16.5.1 (App Router)   |
| React           | 19.3.1                |
| TypeScript      | 5.9.3, `strict: true` |
| PostgreSQL      | Neon PostgreSQL 18 — branche de développement `production` |
| Prisma          | 7.10.1                |
| Better Auth     | 1.7.30                |
| Tailwind CSS    | 4.3.3                 |
| shadcn/ui       | style `radix-nova`    |
| Zod             | 4.6.7                 |
| Vitest          | 5.1.2                 |

## Démarrage rapide (local)

Prérequis : Node.js ≥ 20.19 (22 ou 26 recommandé), npm, PostgreSQL local ou Neon.

```bash
npm install
cp .env.example .env
# Renseigner DATABASE_URL, DATABASE_URL_UNPOOLED et BETTER_AUTH_SECRET dans .env
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Sous PowerShell, remplacer `cp` par `Copy-Item`.

`npm install` n'exige pas de configuration : la génération du client Prisma est
lancée par `npm run db:generate`, et automatiquement avant `npm run dev` et
`npm run build`.

Comptes de démonstration locaux (fictifs) :

| Rôle          | E-mail                        | Mot de passe      |
| ------------- | ----------------------------- | ----------------- |
| Administrateur | `admin@sigsir.local`         | `SigsirDemo!2026` |
| Agent          | `agent.bernard@sigsir.local` | `SigsirDemo!2026` |
| Agent          | `agent.tazi@sigsir.local`    | `SigsirDemo!2026` |
| Conducteur     | `conducteur@sigsir.local`    | `SigsirDemo!2026` |

Ces comptes ne sont créés que par `npm run db:seed`, jamais automatiquement dans
un environnement déployé. Le seed refuse de s'exécuter en production sans
autorisation explicite.

## Scripts

```bash
npm run dev               # serveur de développement
npm run build             # build de production
npm run start             # serveur de production après build
npm run lint              # ESLint
npm run typecheck         # tsc --noEmit
npm test                  # tests Vitest (unitaire + intégration si configurée)
npm run db:generate       # génère le client Prisma 7
npm run db:migrate        # crée/applique une migration de développement
npm run db:migrate:deploy # applique les migrations (Neon / production)
npm run db:seed           # données fictives idempotentes
npm run db:studio         # Prisma Studio
npm run db:reset          # réinitialise la base de développement
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Gestion des infractions Phase 2B](docs/VIOLATIONS.md)
- [Paiements simulés Phase 2C](docs/PAYMENTS.md)
- [Modèles métier, routes et opérations Phase 2A à 2D](docs/MODULES.md)
- [Base de données](docs/DATABASE.md)
- [Développement, Neon et tests](docs/DEVELOPMENT.md)
- [Variables d'environnement](.env.example)

## Modules opérationnels

| Module | Route | Opérations |
| --- | --- | --- |
| Infractions | `/infractions` | Registre, recherche, filtres avancés, pagination, saisie, détail, édition contrôlée, contestation, annulation, historique |
| Types d'infractions | `/types-infractions` | Liste, recherche, filtre actif/inactif, pagination, création, édition, activation/désactivation, suppression si aucune infraction, détail |
| Conducteurs | `/conducteurs` | Liste, recherche nom/permis/téléphone, filtre compte, pagination, création, édition, détail, liaison de compte, véhicules, infractions et impayés |
| Véhicules | `/vehicules` | Liste, recherche immatriculation/marque/modèle, filtres type/conducteur, pagination, création, édition, détail, conducteur et historique |
| Paiements | `/paiements` | Registre, recherche, filtres méthode/statut/date, pagination, encaissement simulé, détail, reçu imprimable, remboursement admin |
| Utilisateurs | `/utilisateurs` | Registre ADMIN, recherche nom/e-mail, pagination, création, édition identité/rôle, activation/désactivation, audit |

Les agents disposent d'un accès en lecture aux registres. Ils peuvent enregistrer
des infractions, modifier leurs propres constats tant que ceux-ci sont en
attente ou contestés, et encaisser des paiements simulés. Les annulations,
contestations et remboursements sont réservés aux administrateurs. Chaque
opération est contrôlée par permission serveur et journalisée. Le registre des
utilisateurs et toutes les mutations de compte sont réservés aux ADMIN.

## Rôles

| Rôle            | Accès                                                                 |
| --------------- | --------------------------------------------------------------------- |
| `ADMIN`         | Administration complète : utilisateurs, journal, paramètres, données. |
| `OFFICER`       | Dossiers conducteurs/véhicules, infractions, amendes et rapports.     |
| `DRIVER`        | Uniquement son profil, ses véhicules, ses infractions et paiements.   |

Chaque requête protégée vérifie la session **et** le rôle en base. Les liens
masqués ne constituent jamais une protection.

## Captures

| Connexion | Espace conducteur |
| --- | --- |
| ![Connexion](docs/screenshots/01-connexion.png) | ![Espace conducteur](docs/screenshots/03-espace-conducteur.png) |

| Mobile | Navigation mobile |
| --- | --- |
| ![Mobile](docs/screenshots/04-espace-conducteur-mobile.png) | ![Navigation mobile](docs/screenshots/05-navigation-mobile.png) |

## Vérifications effectuées

- `npx prisma validate`, `npx prisma migrate dev` et `npx prisma db seed` exécutés
  sur PostgreSQL 18.6 local.
- Projet Neon provisionné via `neon init` puis `neon deploy`
  (branche `production`, région `aws-eu-central-1`). Cette branche est la base
  de développement du projet : elle ne contient aucune donnée réelle.
- Chaîne complète appliquée sur Neon `production` :
  - `20261212154128_init` ;
  - `20261212162121_add_driver_identity_names` ;
  - `20261213110000_add_violation_idempotency_and_status_reasons` ;
  - `20261213130000_add_payment_management`.
- Une copie de travail `dev-phase-2a` existe également et a servi aux tests
  Phase 2C ; elle contient des paiements E2E supplémentaires.
- Seed exécuté sur `production` : 4 utilisateurs, 4 conducteurs, 5 véhicules,
  15 infractions, 8 paiements fictifs. Les campagnes E2E ajoutent des paiements
  simulés supplémentaires, identifiables par leurs notes.
- `npx auth check schema` : succès.
- `npm run typecheck` : succès.
- `npm run lint` : succès.
- `npm test` : **111 tests réussis**, dont 44 tests d'intégration PostgreSQL
  exécutés sur une base de test locale isolée et nettoyés après chaque
  exécution. Les 15 scénarios paiements couvrent paiement total/partiel,
  montants invalides, surpaiement, PV annulé/contesté, idempotence, concurrence,
  rôles, isolation conducteur, transition `PAID`, audit et précision décimale.
  Les 9 scénarios utilisateurs couvrent création/hachage, doublon d'e-mail,
  édition, auto-protection, révocation de session, permissions et audit.
- Tests Phase 2C exécutés aussi contre la branche Neon `dev-phase-2a` :
  35/35 tests d'intégration réussis.
- Tests de bout en bout Phase 2C dans Chrome headless, via
  `scripts/e2e-payment.cjs`, contre le build de production local : connexion,
  registre, aperçu serveur du solde, paiement partiel de 5,00 € sur
  `INF-2026-0010`, détail, reçu imprimable, PDF et registre rafraîchi.
  Captures et PDF dans `e2e-artifacts/` (non versionné).
- Tests de bout en bout Phase 2D dans Chrome headless, via
  `scripts/e2e-users.cjs`, contre le build local : liste, création d'un compte
  OFFICER, édition, désactivation/réactivation, recherche, refus d'accès OFFICER
  et audit `USER_CREATED`/`USER_UPDATED`/`USER_DEACTIVATED`/`USER_ACTIVATED`.
  Le compte de test est supprimé en fin de scénario.
- Tests de bout en bout Phase 2B dans un navigateur, contre la branche Neon
  `dev-phase-2a` :
  - saisie d'une infraction avec véhicule Seed, conducteur automatique,
    catégorie active, tarif de 135,00 € et confirmation ;
  - référence serveur et montant snapshot ;
  - modification par l'agent sans altérer le tarif ;
  - recherche par référence, filtres catégorie/statut/date et pagination ;
  - présence de l'infraction sur le tableau de bord ;
  - contestation, clôture de litige et annulation par l'administrateur avec
    motifs et historique ;
  - refus d'accès du conducteur au registre.
  - Aucune erreur console/page navigateur.
  - Données E2E nettoyées : retour à 4 / 4 / 5 / 15 / 8.
- `npm run build` puis `npm start` contre la branche `dev-phase-2a` : build de
  production réussi et routes principales en HTTP 200.
- Captures de preuve : [registre](docs/screenshots/10-infractions.png),
  [formulaire](docs/screenshots/11-infraction-nouvelle.png),
  [détail](docs/screenshots/12-infraction-detail.png),
  [tableau de bord Neon](docs/screenshots/06-neon-dashboard.png).
- Connexion HTTP réelle, tableau de bord, espace conducteur, déconnexion,
  inscription conducteur et cloisonnement des rôles vérifiés dans un navigateur.
- Tentative d'injection du rôle `ADMIN` à l'inscription via l'API Better Auth :
  rôle persisté `DRIVER`, aucun administrateur créé.

## Points ouverts

- **Attention au nom de branche** : la branche Neon `production` est la base de
  développement de ce projet éducatif, sans données réelles. Elle a reçu toute la
  chaîne de migrations. Aucun environnement de production réel n'est déployé.
- La branche `dev-phase-2a` expire automatiquement le **19 décembre 2026**
  (politique `neon.ts`). La recréer depuis `production` si elle disparaît.
- La gestion des comptes est volontairement basique : pas de réinitialisation de
  mot de passe, d'invitation par e-mail, de vérification d'e-mail, de MFA ni de
  personnalisation des permissions. Les modules Rapports, Activités et Paramètres
  restent des pages d'attente ou des fonctionnalités partielles.
- Les remboursements sont totaux uniquement, un par paiement, et réservés aux
  administrateurs. Aucun ajustement manuel de solde n'existe.
- Pas de suppression d'infraction, de conducteur, de véhicule ou de compte
  exposée dans l'interface ; l'historique est ainsi préservé par conception.
- Pas de paiement réel, conformément au cadre du projet.
- Les scénarios E2E navigateur Phase 2C et 2D sont versionnés
  (`scripts/e2e-payment.cjs`, `scripts/e2e-users.cjs`) mais ne sont pas branchés
  à une CI : ils exigent Chrome, un build et un serveur local.
- `npm audit` signale une vulnérabilité ReDoS (`effect`, GHSA-7589-6fvf-x4pw)
  transitivement via la CLI `prisma@7.10.1`. Le correctif proposé par npm
  rétrograderait vers Prisma 6, ce qui contredirait le choix Prisma 7. La
  dépendance est utilisée par l'outillage CLI, pas par le rendu des pages ; à
  surveiller lors d'une prochaine version stable de Prisma 7.

## Configuration Neon

Le projet est lié à Neon par `neon.ts` et `.neon` (ce dernier ignoré par Git).
Sur une nouvelle machine ou un nouvel environnement :

```bash
neon link --project-id wild-darkness-65380600 --branch production
neon deploy
```

`neon deploy` applique `neon.ts` et injecte les variables Neon dans `.env`.
L'application utilise :

```dotenv
# Connexion pooled, utilisée par l'application
DATABASE_URL="postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require"

# Connexion directe, utilisée par Prisma Migrate et le seed
DATABASE_URL_UNPOOLED="postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"

BETTER_AUTH_SECRET="<secret de 32 caractères minimum>"
BETTER_AUTH_URL="http://localhost:3000"
```

`DIRECT_URL` reste accepté comme surcharge explicite pour un environnement
non-Neon. Le guide complet se trouve dans
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
# SIR
