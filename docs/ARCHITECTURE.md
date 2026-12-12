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
    drivers/                service du portail conducteur
  lib/
    api/                    réponses API normalisées
    auth/                   Better Auth + garde d'accès serveur
    db/                     singleton Prisma et erreurs sûres
    permissions/            matrice de rôles centralisée
    validations/            schémas Zod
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
| Annuler / modifier une infraction     |  ✓    |         |        |
| Consulter conducteurs / véhicules     |  ✓    |   ✓     |        |
| Consulter les amendes / paiements     |  ✓    |   ✓     |        |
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

## Server Actions et validation

| Action                 | Fichier                                         | Contrôles                     |
| ---------------------- | ----------------------------------------------- | ----------------------------- |
| Connexion              | `features/auth/actions/login.ts`                | Zod, compte actif, Better Auth |
| Inscription conducteur | `features/auth/actions/register.ts`             | Zod, doublons, compensation   |
| Déconnexion            | `features/auth/actions/logout.ts`               | Session, audit                |

Toutes les entrées sont validées par Zod. Le rôle n'est jamais transmis lors de
l'inscription : le schéma Prisma applique `DRIVER` et Better Auth interdit le
champ (`input: false`).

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
- Les autres opérations de la Phase 1 passent par des Server Actions.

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

- Phase 2 : CRUD infractions, conducteurs, véhicules, catégories, amendes,
  paiements simulés, utilisateurs, journal et rapports.
- Phase 3 : export PDF/CSV, notifications opérationnelles, tests de bout en bout.
- Déploiement : Neon + hébergeur Next.js compatible, secrets injectés par
  l'environnement.
