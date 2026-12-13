# Développement SIGSIR

## Prérequis

- Node.js ≥ 20.19 (22.x, 24.x ou 26.x recommandé).
- npm (le dépôt utilise `package-lock.json`).
- PostgreSQL local **ou** un projet Neon.
- Git.

Vérifier :

```bash
node --version
npm --version
git --version
```

## Installation

```bash
npm install
cp .env.example .env
# Renseigner les variables, puis :
npm run db:generate
```

Sous PowerShell, utiliser `Copy-Item .env.example .env`.

`npm install` ne nécessite aucune variable d'environnement. Le client Prisma
n'est pas versionné ; il est généré par `npm run db:generate`, et automatiquement
avant `npm run dev` et `npm run build` (`predev` / `prebuild`).

## Variables d'environnement

Copier le modèle :

```bash
cp .env.example .env
```

Puis renseigner :

| Variable | Rôle | Obligatoire |
| --- | --- | --- |
| `DATABASE_URL` | connexion PostgreSQL **pooled** (runtime) | oui |
| `DATABASE_URL_UNPOOLED` | connexion Neon directe (migrations/seed) | oui avec Neon |
| `DIRECT_URL` | surcharge directe explicite (non-Neon / historique) | non |
| `BETTER_AUTH_SECRET` | signature des sessions, ≥ 32 caractères | oui |
| `BETTER_AUTH_URL` | URL publique exacte de l'app | oui |
| `TEST_DATABASE_URL` | base isolée pour les tests d'intégration | non |

`neon deploy` écrit `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_BRANCH`,
`NEON_BRANCH_ID` et `NEON_FUNCTION_HOST_SUFFIX` dans `.env`. `DIRECT_URL` reste
prioritaire s'il est présent ; sinon Prisma utilise `DATABASE_URL_UNPOOLED`.

Générer un secret :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

`.env` est ignoré par Git. Ne jamais exposer ces variables avec un préfixe
`NEXT_PUBLIC_`.

## Sécurité des branches Neon

Avant toute migration ou opération destructive :

```bash
neon status
```

La base de développement du projet est la branche Neon nommée
**`production`**. Ce nom est historique et trompeur : elle ne contient aucune
donnée réelle et sert uniquement au prototype éducatif SIGSIR. Elle a reçu
toute la chaîne de migrations Phase 1, 2A, 2B et 2C.

La branche **`dev-phase-2a`** est une copie de travail secondaire utilisée pour
les campagnes E2E ; elle expire le 19 décembre 2026 selon la politique de
`neon.ts`.

Rejoindre la base de développement :

```bash
neon checkout production
```

Avant toute migration, vérifier la branche et l'URL affichées par
`npx prisma migrate status`. Ne pas confondre le nom de branche `production`
avec un déploiement de production réel : aucun environnement de production
n'est déployé pour ce projet.

`.neon` est ignoré par Git. Attention : Next.js charge automatiquement
`.env.production.local` en production ; ne pas y stocker une sauvegarde
d'environnement. Utiliser un nom non reconnu, par exemple
`.env.production.bak`, qui contient ici les identifiants de la branche de
développement `production`.

## Configurer Neon

Le projet est déjà lié à un projet Neon par `.neon` (ignoré par Git) et déclare
ses services dans `neon.ts`. Pour reproduire ce branchement sur une nouvelle
machine :

```bash
neon --version                  # CLI installée et authentifiée
neon init -y \
  --org-id org-floral-wave-29787275 \
  --project-id wild-darkness-65380600 \
  --branch production \
  --services postgres
neon deploy
```

`neon deploy` applique `neon.ts`, provisionne le service Postgres et injecte les
variables Neon dans `.env`. La branche `production` étant la base de
développement du projet, s'y placer avant d'appliquer les migrations :

```bash
neon checkout production
npm run db:migrate:deploy
npm run db:seed          # développement/démonstration uniquement
```

Le projet utilise :
- la connexion **pooled** `DATABASE_URL` pour l'application Next.js ;
- la connexion **directe** `DATABASE_URL_UNPOOLED` pour Prisma Migrate et le seed.

Le driver retenu est `pg` via `@prisma/adapter-pg`, adapté au runtime Node.js de
Next.js et au pooler transactionnel Neon. Le pool Prisma est un singleton
(5 connexions maximum) et n'est pas recréé à chaque requête.

En production (`NODE_ENV=production`), Better Auth émet un cookie
`__Secure-sigsir.session_token` avec les attributs `HttpOnly`, `Secure` et
`SameSite=Lax`. L'application doit donc être servie en HTTPS.

Si la première connexion Prisma retourne `P1001`, `Authentication timed out` ou
une erreur de transaction après une période de suspension du compute Neon,
relancer la commande : le réveil du compute peut dépasser le délai de connexion
initial. `neon postgres computes list` permet de vérifier que le compute est
`active`. Les tests automatisés utilisent une base locale isolée pour ne pas
dépendre de cette latence réseau.

## Base locale (optionnelle, pour développement)

```bash
createdb sigsir_dev
```

Exemple de `.env` local :

```dotenv
DATABASE_URL="postgresql://postgres@127.0.0.1:5432/sigsir_dev"
DIRECT_URL="postgresql://postgres@127.0.0.1:5432/sigsir_dev"
BETTER_AUTH_SECRET="..."
BETTER_AUTH_URL="http://localhost:3000"
```

## Migrations

Créer une migration en développement :

```bash
npm run db:migrate -- --name ma_modification
```

Appliquer les migrations existantes (Neon, CI, environnement déployé) :

```bash
npm run db:migrate:deploy
```

Inspecter le SQL généré dans `prisma/migrations/` avant de le committer.
Le workflow normal est la migration versionnée, pas `prisma db push`.

Vérifier que la CLI charge bien la connexion directe :

```bash
npx prisma validate
```

## Seed

```bash
npm run db:seed
```

Le seed est idempotent : il peut être relancé sans dupliquer les données.

Comptes créés (données fictives) :

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| ADMIN | `admin@sigsir.local` | `SigsirDemo!2026` |
| OFFICER | `agent.bernard@sigsir.local` | `SigsirDemo!2026` |
| OFFICER | `agent.tazi@sigsir.local` | `SigsirDemo!2026` |
| DRIVER | `conducteur@sigsir.local` | `SigsirDemo!2026` |

Le seed refuse de s'exécuter lorsque `NODE_ENV=production`, sauf si
`ALLOW_SEED_IN_PRODUCTION=true`. Ne pas activer ce flag sur un environnement
réel : aucun administrateur ne doit être créé automatiquement en production.

## Créer le premier administrateur de développement

La voie normale est le seed :

```bash
npm run db:seed
```

Puis se connecter avec `admin@sigsir.local` / `SigsirDemo!2026`.

Il n'existe **aucune route publique d'inscription administrateur**. Le rôle
`ADMIN` ne peut pas être fourni par un formulaire client. Pour un nouvel
environnement de développement, adapter `prisma/seed.ts` ou écrire un script
d'administration explicite, exécuté avec les secrets serveur. Depuis la Phase 2D,
un administrateur connecté peut créer des comptes ADMIN, OFFICER ou DRIVER depuis
`/utilisateurs/nouveau` ; l'action serveur exige la permission `USERS_MANAGE`.

## Lancer l'application

```bash
npm run dev
```

<http://localhost:3000>

Pages utiles :

- `/login`, `/register`
- `/dashboard` (ADMIN/OFFICER)
- `/types-infractions`, `/types-infractions/[id]` (CRUD catégories)
- `/infractions`, `/infractions/[id]`, `/infractions/[id]/modifier` (registre et cycle de vie des infractions)
- `/infractions/nouvelle` (saisie d'un procès-verbal)
- `/conducteurs`, `/conducteurs/[id]` (registre conducteurs)
- `/vehicules`, `/vehicules/[id]` (registre véhicules)
- `/paiements`, `/paiements/nouveau`, `/paiements/[id]`, `/paiements/[id]/recu`
- `/utilisateurs`, `/utilisateurs/nouveau`, `/utilisateurs/[id]` (ADMIN)
- `/espace-conducteur` (DRIVER)
- `/profil`
- `/api/health`
- `/acces-refuse`

Le détail des opérations et des scénarios de test se trouve dans
[MODULES.md](MODULES.md).

## Qualité et tests

```bash
npm run typecheck
npm run lint
npm run db:generate   # si le client n'a pas encore été généré
npm test
npm run build
```

Les tests unitaires couvrent la matrice de permissions, le cloisonnement des
dossiers, les schémas Zod, les règles CRUD, la pagination, la comptabilité des
paiements et la gestion des comptes. La suite inclut **111 tests** : 67 unitaires
et 44 tests d'intégration PostgreSQL (dont les 15 scénarios paiements de la
Phase 2C et les 9 scénarios utilisateurs de la Phase 2D).

### Tests d'intégration PostgreSQL

Ils sont ignorés si `TEST_DATABASE_URL` n'est pas défini. La suite locale utilise
une base PostgreSQL isolée. Une campagne explicite peut cibler la branche Neon
de développement en passant son URL directe dans `TEST_DATABASE_URL`.

```bash
createdb sigsir_test
```

Puis, dans `.env` :

```dotenv
TEST_DATABASE_URL="postgresql://postgres@127.0.0.1:5432/sigsir_test"
```

Appliquer les migrations à cette base de test (la CLI utilise `DIRECT_URL` ou, à
défaut, `DATABASE_URL_UNPOOLED`) :

```bash
# Bash/macOS/Linux
DIRECT_URL="postgresql://postgres@127.0.0.1:5432/sigsir_test" npx prisma migrate deploy

# PowerShell
$env:DIRECT_URL="postgresql://postgres@127.0.0.1:5432/sigsir_test"
npx prisma migrate deploy
```

Relancer :

```bash
npm test
```

Les tests d'intégration vérifient notamment :

- l'immutabilité de `fineAmountSnapshot` ;
- l'unicité des catégories, permis et immatriculations ;
- la liaison conducteur-compte et le refus de doubles liaisons ;
- la validation d'un conducteur référencé par un véhicule ;
- la restriction de suppression d'une catégorie ou d'un conducteur utilisé ;
- l'exclusion des catégories inactives des choix de nouvelles infractions ;
- l'écriture d'audit dans la transaction ;
- les refus d'autorisation pour les agents et conducteurs ;
- l'enregistrement d'une infraction avec référence serveur et snapshot ;
- l'idempotence et les doublons ;
- les catégories inactives, véhicules inexistants et incohérences de relation ;
- les transitions de statut et l'interdiction de forcer `PAID` ;
- le rollback lorsque l'audit échoue ;
- la modification propriétaire et administrative des infractions ;
- les paiements partiels/totaux, soldes, surpaiement, idempotence, concurrence,
  unicité des références, isolation conducteur et remboursements (Phase 2C) ;
- la création de compte avec hash Better Auth, les doublons d'e-mail, l'édition
  identité/rôle, l'activation/désactivation, la révocation de session,
  l'auto-protection administrateur et l'audit utilisateur (Phase 2D).

### Vérification E2E navigateur

Le scénario Phase 2C est versionné dans `scripts/e2e-payment.cjs` : connexion,
registre, recherche du PV, aperçu serveur du solde, encaissement, détail, reçu
imprimable et registre rafraîchi. Le scénario Phase 2D est dans
`scripts/e2e-users.cjs`. Les deux pilotent un Chrome headless via le protocole
DevTools. Le scénario utilisateurs vérifie la liste, la création, l'édition, la
désactivation/réactivation, la recherche, le refus d'accès OFFICER et les entrées
d'audit, puis supprime le compte de test.

```bash
# Serveur de production local déjà construit, sur un port dédié
node node_modules/next/dist/bin/next start -p 3001

# Chrome avec port de débogage
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --remote-debugging-port=9222 --user-data-dir="$env:TEMP\sigsir-e2e-chrome" about:blank

$env:E2E_BASE_URL="http://127.0.0.1:3001"
node scripts/e2e-payment.cjs
node scripts/e2e-users.cjs
```

Variables : `E2E_VIOLATION_REFERENCE`, `E2E_PAYMENT_AMOUNT`,
`E2E_EXPECTED_FINE`, `E2E_NOTES`, `E2E_PAYMENT_ID`, `E2E_EXPECTED_STATUS`,
`E2E_EMAIL`, `E2E_PASSWORD`, `E2E_CDP_URL`. Le scénario utilisateurs accepte en
plus `E2E_USERS_PASSWORD` (mot de passe du compte créé). Les captures et le PDF
sont écrits dans `e2e-artifacts/` (non versionné). Les scripts ne créent que des
données simulées sur la branche de développement.

Les vérifications des Phases 2A et 2B ont également été effectuées dans un
navigateur contre la branche `dev-phase-2a`. La Phase 2C a été vérifiée contre
la branche de développement `production` après application des migrations. La
Phase 2D a été vérifiée dans Chrome headless contre le build local sur la même
branche.

## Vérifier l'authentification à la main

1. Ouvrir `/dashboard` sans session : redirection vers `/login` (proxy).
2. Se connecter avec l'administrateur.
3. Vérifier le tableau de bord, les agrégations et le menu profil.
4. Se déconnecter : retour à `/login`.
5. Se connecter avec `conducteur@sigsir.local`.
6. Vérifier que `/dashboard` redirige vers `/acces-refuse`.
7. Vérifier que `/espace-conducteur` ne montre que le dossier de ce conducteur.
8. Se connecter avec un agent, vérifier que `/utilisateurs` est refusé.
9. En ADMIN, créer un compte depuis `/utilisateurs/nouveau`, le modifier, le
   désactiver puis le réactiver ; vérifier le journal.
10. Vérifier qu'un administrateur ne peut ni se désactiver ni retirer son propre
    rôle ADMIN.
11. Désactiver un compte en base (`isActive = false`) : la session existante est
    invalidée au prochain chargement et la connexion est refusée.

## Ajouter un module métier

1. Définir un schéma Zod dans `src/lib/validations/`.
2. Ajouter les permissions nécessaires dans `src/lib/permissions/`.
3. Écrire la lecture/écriture dans un service `server-only` ou un repository.
4. Créer une Server Action protégée par `requireActionPermission()`.
5. Vérifier la propriété de l'enregistrement (surtout pour un conducteur).
6. Revalider uniquement les chemins concernés.
7. Écrire les tests de validation et d'autorisation.
8. Remplacer la page d'attente du module.

## Dépannage

### `P1001` / base inaccessible

- Vérifier `DATABASE_URL` (pooled) pour l'application.
- Vérifier `DATABASE_URL_UNPOOLED` (ou `DIRECT_URL`) pour les migrations.
- Vérifier que le projet Neon n'est pas suspendu et que `sslmode=require` est
  présent.
- Après une longue inactivité, relancer la commande : le réveil du compute Neon
  peut dépasser le premier délai de connexion.
- `neon postgres computes list` doit montrer un compute `active`.
- `npm run db:migrate:deploy` doit utiliser la connexion directe.

### `prisma generate` échoue après installation

- Vérifier que `DIRECT_URL` ou `DATABASE_URL_UNPOOLED` est présent.
- Lancer `npx prisma generate` manuellement.
- Vérifier que `prisma.config.ts` n'a pas été renommé.

### Erreur d'hydratation liée à une extension Chrome

Si la console affiche des attributs `crxlauncher`, `crxlauncher-bridged`,
`crxemulator` ou `crxemulator-bridged` sur `<html>`, l'injection provient d'une
extension de navigateur (CRX Launcher), pas du rendu SIGSIR. Le layout racine
utilise `suppressHydrationWarning` uniquement sur la balise `<html>` pour ignorer
ces attributs externes. Vérifier dans un profil sans extension ; si l'erreur
persiste sans extension, il s'agit alors d'une vraie divergence à corriger.

### Le cookie de session n'est pas reconnu

- `BETTER_AUTH_URL` doit correspondre exactement à l'origine utilisée.
- Le préfixe de cookie est `sigsir`, aussi utilisé par `src/proxy.ts`.
- En production, le cookie `__Secure-sigsir.session_token` exige HTTPS.
- Vérifier que `BETTER_AUTH_SECRET` n'a pas changé, ce qui invaliderait les
  sessions.

### Audit npm

`npm audit` remonte une vulnérabilité ReDoS dans `effect`, dépendance transitive
de la CLI `prisma@7.10.1`. Le correctif automatique proposé rétrograde vers
Prisma 6, incompatible avec les conventions Prisma 7 du projet. La dépendance
concerne l'outillage CLI, pas le bundle client. Ne pas exécuter
`npm audit fix --force` sans revue ; mettre à jour dès qu'une version Prisma 7
stable corrigée est disponible.

### Erreur de schéma Better Auth

```bash
npx auth check schema --config src/lib/auth/server.ts
```

### TypeScript ne trouve pas le client Prisma

```bash
npm run db:generate
```

Le répertoire `src/generated/prisma` est ignoré par Git, mais recréé par
`postinstall`.

## Conventions

- Interface et messages en français ; code et noms techniques en anglais.
- Aucun accès Prisma dans un composant client.
- Aucune Server Action sans validation Zod et vérification de permission.
- Pas de montant ou de statut accepté depuis le client.
- Migrations versionnées, jamais de SQL destructif non revu.
- Secrets uniquement dans `.env` ou l'environnement d'hébergement.
