# Modules opérationnels — Phases 2A à 2D

Cette page décrit les registres CRUD ajoutés en Phase 2A, leurs routes,
services, Server Actions, règles métier et procédures de vérification. Le module
central des infractions (Phase 2B) est décrit dans
[VIOLATIONS.md](VIOLATIONS.md), le module paiements (Phase 2C) dans
[PAYMENTS.md](PAYMENTS.md) et la gestion des comptes (Phase 2D) ci-dessous.

## Principes communs

- Toutes les pages sont protégées par `requirePagePermission()`.
- Toutes les Server Actions appellent `requireActionPermission()` avant toute
  lecture ou écriture.
- Les entrées sont validées par Zod côté serveur, jamais uniquement côté client.
- Les identifiants, rôles et propriétaires ne sont jamais considérés comme
  fiables parce qu'ils viennent du navigateur.
- Les mutations métier et leur `ActivityLog` sont écrites dans la même
  transaction Prisma.
- Les erreurs Prisma sont traduites en messages sûrs.
- Aucune opération ne renvoie un faux succès.

## Permissions

| Opération | ADMIN | OFFICER | DRIVER |
| --- | :---: | :---: | :---: |
| Consulter catégories | ✓ | ✓ | |
| Créer/modifier/activer/supprimer catégories | ✓ | | |
| Consulter conducteurs | ✓ | ✓ | |
| Créer/modifier/lier un conducteur | ✓ | | |
| Consulter ses propres données conducteur | | | ✓ |
| Consulter véhicules | ✓ | ✓ | |
| Créer/modifier un véhicule | ✓ | | |
| Consulter ses propres véhicules | | | ✓ |
| Consulter les paiements | ✓ | ✓ | |
| Enregistrer un paiement simulé | ✓ | ✓ | |
| Rembourser un paiement | ✓ | | |
| Consulter son historique de paiements | | | ✓ |
| Lister, créer et modifier des comptes | ✓ | | |
| Activer/désactiver un compte | ✓ | | |

## A — Types d'infractions

### Routes

| Route | Description |
| --- | --- |
| `/types-infractions` | Liste, recherche par nom, filtre actif/inactif, pagination |
| `/types-infractions/nouvelle` | Création |
| `/types-infractions/[id]` | Détail, tarif, compteur et dernières infractions liées |
| `/types-infractions/[id]/modifier` | Modification |

### Fichiers

- Validation : `src/features/violation-categories/category.validation.ts`
- Service : `src/features/violation-categories/category.service.ts`
- Actions : `src/features/violation-categories/category.actions.ts`
- Formulaires/confirmation : `src/features/violation-categories/components/`

### Fonctions serveur

- `listCategories()`
- `getCategoryDetails()`
- `listSelectableCategories()`
- `createCategory()`
- `updateCategory()`
- `setCategoryActive()`
- `deleteCategory()`

### Règles

- Nom obligatoire, 2–80 caractères, unique sans tenir compte de la casse.
- Description optionnelle, 500 caractères maximum.
- Tarif strictement positif, au maximum deux décimales, stocké en
  `Decimal(12,2)`.
- Une catégorie inactive est exclue de `listSelectableCategories()` et ne devra
  pas être sélectionnable lors de l'implémentation du module Infractions.
- Modifier un tarif n'altère jamais `Violation.fineAmountSnapshot`.
- La suppression est refusée si des infractions historiques référencent la
  catégorie. La désactivation est alors la voie prévue.
- L'interface n'affiche le bouton de suppression que si le compteur
  d'infractions est nul ; le serveur et la contrainte PostgreSQL `RESTRICT`
  restent la vraie protection.

### Audit

- `CATEGORY_CREATED`
- `CATEGORY_UPDATED`
- `CATEGORY_ACTIVATED`
- `CATEGORY_DEACTIVATED`
- `CATEGORY_DELETED`

## B — Conducteurs

### Routes

| Route | Description |
| --- | --- |
| `/conducteurs` | Liste, recherche nom/permis/téléphone, filtre compte, pagination |
| `/conducteurs/nouveau` | Création |
| `/conducteurs/[id]` | Profil, compte, véhicules, infractions, impayés, liaison de compte |
| `/conducteurs/[id]/modifier` | Modification |

### Fichiers

- Validation : `src/features/drivers/driver.validation.ts`
- Service : `src/features/drivers/driver.service.ts`
- Actions : `src/features/drivers/driver.actions.ts`
- Formulaires : `src/features/drivers/components/`

### Fonctions serveur

- `listDrivers()`
- `getDriverDetails()`
- `getDriverOptions()`
- `createDriver()`
- `updateDriver()`
- `linkDriverAccount()`

### Règles

- Prénom et nom obligatoires pour tout nouveau dossier.
- Les noms affichés proviennent du compte lié lorsqu'il existe, sinon des champs
  `Driver.firstName` / `Driver.lastName`.
- Le numéro de permis est unique, normalisé en majuscules.
- Le téléphone et la date de naissance sont validés côté serveur.
- Aucun conducteur ne peut être supprimé depuis l'interface ; ses relations
  historiques sont donc conservées.
- La liaison à un compte exige :
  - un compte existant ;
  - rôle `DRIVER` ;
  - compte actif ;
  - aucun dossier conducteur déjà lié à ce compte ;
  - un dossier cible non déjà lié.
- La mise à jour d'un conducteur lié synchronise le prénom/nom du compte dans la
  même transaction.
- Aucune duplication de dossier n'est créée lors de la liaison.

### Audit

- `DRIVER_CREATED`
- `DRIVER_UPDATED`
- `DRIVER_ACCOUNT_LINKED`

## C — Véhicules

### Routes

| Route | Description |
| --- | --- |
| `/vehicules` | Liste, recherche immatriculation/marque/modèle, filtres type/conducteur, pagination |
| `/vehicules/nouveau` | Création |
| `/vehicules/[id]` | Détail, conducteur associé, historique |
| `/vehicules/[id]/modifier` | Modification |

### Fichiers

- Validation : `src/features/vehicles/vehicle.validation.ts`
- Service : `src/features/vehicles/vehicle.service.ts`
- Actions : `src/features/vehicles/vehicle.actions.ts`
- Formulaire : `src/features/vehicles/components/vehicle-form.tsx`

### Fonctions serveur

- `listVehicles()`
- `getVehicleDetails()`
- `createVehicle()`
- `updateVehicle()`

### Règles

- Immatriculation unique, normalisée en majuscules.
- Marque, modèle et couleur obligatoires avec limites de longueur.
- Le type doit appartenir à l'enum `VehicleType`.
- Le conducteur sélectionné doit exister.
- Aucune suppression de véhicule n'est exposée ; les infractions liées restent
  intactes.
- Le changement de conducteur ne réécrit pas l'historique.

### Audit

- `VEHICLE_CREATED`
- `VEHICLE_UPDATED`

## D — Paiements (Phase 2C)

### Routes

| Route | Description |
| --- | --- |
| `/paiements` | Registre, recherche, filtres méthode/statut/date, pagination |
| `/paiements/nouveau` | Recherche du PV, aperçu du solde, encaissement simulé |
| `/paiements/[id]` | Détail, ventilation comptable, audit, remboursement admin |
| `/paiements/[id]/recu` | Reçu imprimable avec mention de démonstration |

### Fichiers

- Calcul : `src/features/payments/payment-balance.ts`
- Validation : `src/features/payments/payment.validation.ts`
- Service : `src/features/payments/payment.service.ts`
- Actions : `src/features/payments/payment.actions.ts`
- Formulaire : `src/features/payments/components/payment-registration-form.tsx`
- Pages : `src/app/(dashboard)/paiements/`

### Règles

- Relation 1–N : paiements totaux ou partiels, historique jamais réécrit.
- Montant `Decimal` strictement positif, plafonné au solde restant.
- PV annulé ou contesté refusé ; `PAID` dérivé du solde, jamais forcé.
- Références `PAY-…` / `REF-…` générées serveur, uniques en PostgreSQL.
- Verrou `FOR UPDATE` sur l'infraction + transaction `ReadCommitted`.
- Idempotence par clé unique côté base ; rejeu = même paiement.
- Agent enregistreur issu de la session ; audit dans la même transaction.
- Remboursement total, unique, réservé ADMIN, avec motif obligatoire.

### Audit

- `PAYMENT_CREATED`
- `PAYMENT_REFUNDED`
- `VIOLATION_STATUS_CHANGED` (transition automatique)

## E — Utilisateurs (Phase 2D)

### Routes

| Route | Description |
| --- | --- |
| `/utilisateurs` | Liste, recherche nom/e-mail, pagination, accès ADMIN |
| `/utilisateurs/nouveau` | Création d'un compte ADMIN/OFFICER/DRIVER |
| `/utilisateurs/[id]` | Détail, édition identité/rôle, activation/désactivation, audit |

### Fichiers

- Validation : `src/features/users/user.validation.ts`
- Service : `src/features/users/user.service.ts`
- Actions : `src/features/users/user.actions.ts`
- Formulaires/statut : `src/app/(dashboard)/utilisateurs/nouveau/user-create-form.tsx`, `src/app/(dashboard)/utilisateurs/[id]/user-edit-form.tsx`, `src/app/(dashboard)/utilisateurs/[id]/user-status-control.tsx`
- Pages : `src/app/(dashboard)/utilisateurs/`

### Fonctions serveur

- `listUsers()`
- `getUserDetails()`
- `createManagedUser()`
- `updateManagedUser()`
- `setManagedUserActive()`

### Règles

- Accès et mutations réservés à la permission `USERS_MANAGE` (ADMIN).
- Création compatible Better Auth : utilisateur et compte `credential` écrits
  dans une même transaction, mot de passe haché via `hashPassword` ; aucun mot
  de passe ni hash n'est stocké dans `User` ou renvoyé au client.
- E-mail unique, normalisé en minuscules ; doublon refusé.
- Rôle limité à `ADMIN`, `OFFICER` ou `DRIVER`.
- L'e-mail sert d'identifiant et n'est pas modifiable dans ce module.
- Un administrateur ne peut ni se désactiver, ni retirer son propre rôle ADMIN.
- La désactivation conserve toutes les données métier et révoque les sessions ;
  aucune suppression de compte n'est exposée.
- Les enregistrements métier liés (infractions, paiements, audit) restent
  consultables après désactivation.

### Audit

- `USER_CREATED`
- `USER_UPDATED`
- `USER_ROLE_CHANGED`
- `USER_ACTIVATED`
- `USER_DEACTIVATED`

## Vérification manuelle des modules

### Catégories

1. Se connecter en ADMIN.
2. Ouvrir `/types-infractions`, rechercher et filtrer.
3. Créer une catégorie, vérifier le détail et le journal.
4. Soumettre un nom en double : l'erreur serveur doit s'afficher.
5. Modifier le tarif, vérifier qu'une infraction existante conserve son montant
   historique.
6. Désactiver la catégorie via la boîte de confirmation.
7. Tenter de supprimer une catégorie utilisée : refus attendu.
8. Supprimer une catégorie sans infraction : succès attendu.

### Conducteurs

1. Créer un conducteur sans compte.
2. Rechercher par nom, permis ou téléphone.
3. Modifier ses coordonnées.
4. Créer un compte Better Auth de rôle DRIVER sans dossier, puis le lier depuis
   la fiche conducteur.
5. Vérifier qu'une seconde liaison est refusée.
6. Vérifier les véhicules, l'historique et les impayés.
7. Se connecter en conducteur : `/conducteurs` doit être refusé.

### Véhicules

1. Créer un véhicule avec un conducteur existant.
2. Vérifier la recherche par immatriculation et les filtres type/conducteur.
3. Modifier ses caractéristiques ou son conducteur.
4. Vérifier la vue relationnelle depuis la fiche conducteur et la fiche véhicule.
5. Se connecter en agent : les boutons d'écriture sont absents et les routes
   d'écriture redirigent vers `/acces-refuse`.

### Paiements

1. Se connecter en ADMIN ou OFFICER, ouvrir `/paiements/nouveau`.
2. Rechercher une référence de PV valide, vérifier tarif, paiements et solde.
3. Saisir un montant supérieur au solde : refus serveur attendu.
4. Enregistrer un paiement partiel, vérifier le détail, le solde et l'audit.
5. Recharger et soumettre deux fois : un seul paiement doit exister.
6. Imprimer le reçu et vérifier la mention « paiement simulé ».
7. En ADMIN, rembourser le paiement avec un motif, vérifier le statut et
   l'historique.
8. En OFFICER, l'action de remboursement doit être refusée.
9. En DRIVER, `/paiements` doit rediriger vers `/acces-refuse`.

### Utilisateurs

1. Se connecter en ADMIN, ouvrir `/utilisateurs`, rechercher et paginer.
2. Créer un compte OFFICER, vérifier le nom, le rôle et le statut.
3. Se connecter avec ce compte, puis vérifier que `/utilisateurs` redirige vers
   `/acces-refuse`.
4. Modifier le nom et le rôle, vérifier `USER_UPDATED` et `USER_ROLE_CHANGED`.
5. Désactiver le compte via la boîte de confirmation : les sessions sont
   révoquées, les données liées restent intactes.
6. Réactiver le compte.
7. Tenter de désactiver son propre compte ou de retirer son rôle ADMIN : refus
   serveur attendu.

## Vérifications automatiques

- `npm test` exécute les schémas Zod, la matrice de permissions, la pagination et
  les intégrations PostgreSQL.
- Les tests d'intégration vérifient : création, recherche, doublons, liaison de
  compte, conducteur invalide, instantané de tarif, audit transactionnel et
  refus d'autorisation, ainsi que la création/édition/désactivation des comptes
  et les garde-fous administrateur.
- `npm run typecheck`, `npm run lint` et `npm run build` font partie de la
  validation obligatoire.
