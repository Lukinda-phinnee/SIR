# Module paiements — Phase 2C

Ce module permet d'enregistrer et de suivre des paiements **simulés** associés
aux infractions routières. Aucun prestataire de paiement réel n'est connecté :
aucun argent n'est débité, aucune somme n'est transférée. Les reçus produits
portent explicitement la mention « paiement simulé — sans valeur officielle ».

## Modèle de données

- `Payment` est en relation **1–N** avec `Violation` : une infraction peut
  recevoir plusieurs paiements partiels. L'ancienne contrainte unique sur
  `Payment.violationId` a été supprimée par la migration
  `20261213130000_add_payment_management`.
- Chaque paiement conserve son `paymentReference` unique, son montant
  `Decimal(12,2)`, sa méthode simulée, son statut, sa date, l'agent
  `recordedById`, des notes facultatives et une `idempotencyKey` unique.
- `PaymentRefund` est un enregistrement distinct, en relation 1–1 avec un
  paiement. Le paiement d'origine n'est jamais supprimé ni réécrit.

Enums :

- `PaymentMethod` : `CASH`, `BANK_TRANSFER`, `MOBILE_MONEY`, `CARD`.
- `PaymentStatus` : `PENDING`, `COMPLETED`, `FAILED`, `REFUNDED`.
- `ViolationStatus` : `PENDING`, `PAID`, `CANCELLED`, `DISPUTED`.

## Politique comptable

Le solde est calculé exclusivement côté serveur :

```text
solde restant = tarif figé de l'infraction − paiements COMPLETED
```

- Les paiements `REFUNDED` ne comptent plus dans le solde encaissé.
- Les remboursements sont **totaux** et uniques par paiement. Aucun
  remboursement partiel ni ajustement manuel n'est autorisé dans cette phase.
- Une infraction `DISPUTED` ne peut pas recevoir de paiement tant que la
  contestation n'est pas clôturée ; une infraction `CANCELLED` est refusée.
- `PAID` est dérivé du solde (solde ≤ 0), jamais choisi par un utilisateur.
  Un remboursement total d'un paiement sur une infraction `PAID` la repasse à
  `PENDING`.
- Aucune arithmétique flottante n'intervient : `Prisma.Decimal` est utilisé de
  bout en bout, y compris pour les agrégats du tableau de bord.

## Workflow d'encaissement

Routes :

| Route | Rôle |
| --- | --- |
| `/paiements` | Registre filtrable et paginé |
| `/paiements/nouveau` | Recherche du PV, aperçu du solde, encaissement |
| `/paiements/[id]` | Détail, historique d'audit, remboursement admin |
| `/paiements/[id]/recu` | Reçu imprimable (impression navigateur / PDF) |

Le formulaire de `/paiements/nouveau` :

1. recherche le PV par référence côté serveur ;
2. affiche le tarif figé, les paiements antérieurs et le solde ;
3. propose les méthodes simulées et un montant ;
4. demande une confirmation explicite ;
5. recharge intégralement le PV, le solde et l'utilisateur dans la transaction
   avant de créer le paiement.

Aucune valeur monétaire, référence, identité ou statut envoyé par le navigateur
n'est considéré comme autoritatif.

## Concurrence et idempotence

- `registerPayment` ouvre une transaction PostgreSQL `ReadCommitted` et pose un
  verrou `SELECT … FOR UPDATE` sur la ligne `Violation` avant de relire les
  paiements et de calculer le solde. Deux agents concurrents sont donc
  sérialisés : le second voit le paiement du premier et ne peut pas surpayer.
- Le paiement, la mise à jour éventuelle du statut et les entrées
  `ActivityLog` sont écrits dans la même transaction. Un échec d'audit annule
  la mutation financière.
- `Payment.idempotencyKey` est unique en PostgreSQL. Une clé déjà utilisée
  renvoie le paiement d'origine (`created: false`) au lieu d'en créer un second.
  Une clé appartenant à un autre agent est refusée.
- Les références `PAY-…` et `REF-…` sont générées côté serveur et protégées par
  des index uniques. Les collisions sont retentées.
- Les verrous ont un délai borné (`maxWait` 10 s, `timeout` 20 s) pour échouer
  proprement sous charge plutôt que bloquer indéfiniment.

## Permissions

| Capacité | ADMIN | OFFICER | DRIVER |
| --- | --- | --- | --- |
| Voir le registre et les détails | oui | oui | non |
| Enregistrer un paiement | oui | oui | non |
| Rembourser un paiement | oui | non | non |
| Voir son propre historique | — | — | oui (`/espace-conducteur`) |

Les contrôles sont appliqués dans les gardes de page (`requirePagePermission`),
les Server Actions (`requireActionPermission`) et les services
(`assertPermission`). Les boutons masqués ne constituent jamais la sécurité.
`PAYMENTS_CREATE` et `PAYMENTS_REFUND` ont été ajoutés au modèle central.

## Audit

Actions écrites transactionnellement :

- `PAYMENT_CREATED` ;
- `PAYMENT_REFUNDED` ;
- `VIOLATION_STATUS_CHANGED` lorsqu'un paiement ou un remboursement change le
  statut du PV.

Chaque entrée porte l'acteur authentifié, l'entité concernée, la référence, le
montant et le solde résultant. L'historique est affiché sur le détail du
paiement et du PV.

## Reçu

Le reçu `/paiements/[id]/recu` est optimisé pour l'impression navigateur
(`@media print`) et peut être exporté en PDF par le navigateur. Il contient
l'identité SIGSIR, les références paiement/PV, le conducteur, le véhicule, le
tarif initial, le montant reçu, le solde restant, la méthode, la date, l'agent
et la mention obligatoire de démonstration.

## Tableau de bord

Métriques ajoutées à partir des données réelles :

- `totalCollected` : somme des paiements `COMPLETED` sur PV non annulés ;
- `totalOutstanding` : tarif des PV `PENDING`/`DISPUTED` moins leurs paiements
  `COMPLETED` (borné à zéro) ;
- `successfulPayments` : nombre de paiements `COMPLETED` non annulés ;
- `partiallyPaidViolations` : PV `PENDING` avec au moins un paiement
  `COMPLETED` ;
- `collectionRate` : `collectés / (collectés + restant dû)`, en pourcentage ;
- cinq derniers paiements et cinq dernières activités.

Les montants annulés ou remboursés ne sont jamais comptés comme encaissements.

## Tests

- Unitaires : `src/features/payments/payment-balance.test.ts` (12 tests).
- Intégration PostgreSQL : `tests/payments.integration.test.ts` (15 tests) —
  paiement total/partiel, montants invalides, dépassement, PV annulé/contesté,
  idempotence, concurrence, références, rôles, isolation conducteur, transition
  `PAID`, audit, historique et précision décimale.
- E2E navigateur : `scripts/e2e-payment.cjs` (connexion, registre, aperçu,
  encaissement, détail, reçu imprimable, registre rafraîchi).
- Utilitaires : `scripts/db-inspect.cjs`.

## Limites assumées

- Les paiements sont simulés ; aucun statut `FAILED` n'est produit par un
  prestataire réel.
- Les remboursements sont totaux uniquement et réservés aux administrateurs.
- Aucun ajustement manuel de solde n'existe.
- Le reçu est un document HTML imprimable, non signé électroniquement.
- La branche Neon nommée `production` est la base de développement du projet
  (aucune donnée réelle) et a reçu toute la chaîne de migrations. Aucun
  environnement de production réel n'est déployé.
