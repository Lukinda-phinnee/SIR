# SIGSIR

**Système Intelligent de Gestion et de Suivi des Infractions Routières**

Prototype éducatif full-stack de gestion des infractions routières, des conducteurs,
des véhicules, des amendes et des paiements simulés.

> **Prototype scolaire.** SIGSIR n'est connecté à aucun service gouvernemental et
> ne traite aucun paiement réel. Toutes les données de démonstration sont fictives.

![Tableau de bord SIGSIR](docs/screenshots/06-neon-dashboard.png)

## État de la Phase 1

La fondation technique est implémentée et vérifiée localement :

- Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4.
- Composants shadcn/ui (Radix), icônes Lucide.
- PostgreSQL / Prisma 7 avec adaptateur `pg`, schéma normalisé et migration initiale.
- Authentification Better Auth : mots de passe hachés, sessions en base, cookies
  `HttpOnly`, activation/désactivation de compte.
- Autorisations centralisées par rôle, contrôlées côté serveur.
- Coquille applicative responsive inspirée du design Google Stitch fourni :
  sidebar repliable, fil d'Ariane, recherche, notifications, menu profil.
- Tableau de bord alimenté exclusivement par des agrégations Prisma.
- Espace conducteur strictement cloisonné.
- Seed idempotent et tests unitaires + test d'intégration PostgreSQL.
- Projet Neon provisionné (`neon.ts`), migration appliquée et seed chargé sur la
  branche `production`.

**Non inclus dans cette phase** : CRUD complets des modules métier, création
d'utilisateurs depuis l'interface, paiement réel, réinitialisation de mot de passe
et vérification d'e-mail. Voir [les points ouverts](#points-ouverts).

## Stack

| Composant       | Version choisie       |
| --------------- | --------------------- |
| Next.js         | 16.5.1 (App Router)   |
| React           | 19.3.1                |
| TypeScript      | 5.9.3, `strict: true` |
| PostgreSQL      | Neon PostgreSQL 18, branche `production` |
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
- [Base de données](docs/DATABASE.md)
- [Développement, Neon et tests](docs/DEVELOPMENT.md)
- [Variables d'environnement](.env.example)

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
  (branche `production`, région `aws-eu-central-1`).
- Migration initiale appliquée sur Neon avec la connexion directe ;
  seed Neon exécuté : 4 utilisateurs, 4 conducteurs, 5 véhicules, 15 infractions,
  8 paiements.
- `npx auth check schema` : succès.
- `npm run typecheck` : succès.
- `npm run lint` : succès.
- `npm test` : 22 tests réussis, dont 3 tests d'intégration exécutés contre la
  connexion directe Neon (instantané de tarif, unicité du permis, restriction de
  suppression), avec nettoyage des enregistrements de test.
- `npm run build` puis `npm start` contre Neon : build de production réussi,
  `/api/health` répond en HTTP 200 (`database: up`), connexion administrateur et
  tableau de bord rendus avec les agrégations Neon (15 infractions, 5 amendes en
  attente, 330,00 € à recouvrer), sans erreur console navigateur.
- Capture de preuve : [tableau de bord Neon](docs/screenshots/06-neon-dashboard.png).
- Connexion HTTP réelle, tableau de bord, espace conducteur, déconnexion,
  inscription conducteur et cloisonnement des rôles vérifiés dans un navigateur.
- Tentative d'injection du rôle `ADMIN` à l'inscription via l'API Better Auth :
  rôle persisté `DRIVER`, aucun administrateur créé.

## Points ouverts

- Les données de démonstration sont présentes sur la branche Neon `production`
  (projet éducatif fictif). Ne pas les considérer comme des données réelles.
- Les modules Infractions, Conducteurs, Véhicules, Amendes, Utilisateurs,
  Rapports, Activités et Paramètres affichent une page d'attente honnête : aucun
  faux CRUD ni résultat simulé.
- Pas de vérification d'e-mail, de réinitialisation de mot de passe ni de MFA.
- Pas de paiement réel, conformément au cadre du projet.
- Aucun test automatisé de navigateur n'est versionné (vérifications manuelles
  effectuées avec Playwright en dehors du dépôt).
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
