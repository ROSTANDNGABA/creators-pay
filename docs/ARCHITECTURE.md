# Architecture

## Vue d'ensemble

```mermaid
flowchart LR
  M[Application Expo] -- JWT utilisateur --> API[(Supabase<br/>Postgres + RLS + RPC)]
  A[Admin Next.js] -- JWT admin/finance --> API
  M -- initiate-payment --> EF1[Edge Function<br/>initiate-payment]
  EF1 -- service_role --> API
  EF1 --> P{{PaymentProvider<br/>mock / CinetPay}}
  P -- webhook signé --> EF2[Edge Function<br/>payment-webhook]
  EF2 -- re-vérification --> P
  EF2 -- service_role --> API
  DEV[mock-confirm-payment<br/>dev uniquement] -- service_role --> API
  CRON[pg_cron ou<br/>expire-subscriptions] --> API
  API -- Realtime --> M
```

Le client ne détient que la clé `anon`. La clé `service_role` n'existe que dans les Edge Functions (injectée par Supabase) et dans votre terminal pour `scripts/seed.mjs`.

## Flux de paiement

```mermaid
sequenceDiagram
  participant U as Application mobile
  participant I as initiate-payment
  participant DB as Postgres
  participant P as Fournisseur
  participant W as payment-webhook
  U->>I: offer_id, numéro, opérateur (JWT)
  I->>DB: create_pending_payment() [service_role]
  DB-->>I: payments(pending) + subscriptions(pending), montant lu en base
  I->>P: initiate()
  I-->>U: payment_id, référence
  U->>DB: écoute payments (Realtime + sondage 3 s, délai 120 s)
  P->>W: webhook signé
  W->>W: parseWebhook() : signature obligatoire
  W->>P: verify(référence) : le statut annoncé est ignoré
  W->>DB: process_payment_webhook() [service_role]
  Note over DB: verrou FOR UPDATE, uniquement depuis pending,<br/>commission lue dans platform_settings,<br/>wallet + transactions + commissions + notifications<br/>dans une seule transaction
  DB-->>U: payments.status = succeeded (Realtime)
```

Idempotence : `provider_reference` est unique, la ligne est verrouillée et un paiement non `pending` n'est jamais retraité (`already_processed`).

## Modèle de données (simplifié)

```mermaid
erDiagram
  profiles ||--o| private_profiles : "téléphone"
  profiles ||--o| account_flags : suspension
  profiles ||--o| creators : "devient"
  profiles ||--o{ push_tokens : ""
  creators ||--|| creator_wallets : ""
  creators ||--o{ contents : publie
  contents ||--|| content_sources : "lien YouTube protégé"
  creators ||--o{ offers : propose
  offers }o--o{ contents : offer_contents
  profiles ||--o{ subscriptions : ""
  offers ||--o{ subscriptions : ""
  subscriptions ||--o{ payments : ""
  payments ||--o| commissions : ""
  creators ||--o{ transactions : ""
  creators ||--o{ withdrawals : ""
  profiles ||--o{ notifications : ""
  contents ||--o{ reports : ""
```

## Sécurité

- Toutes les tables ont la RLS. `REVOKE ALL` puis `GRANT` par colonne pour `anon` et `authenticated` (migration 4).
- Fonctions financières (`create_pending_payment`, `process_payment_webhook`, `expire_*`) : `service_role` uniquement.
- Fonctions d'administration : `authenticated` peut les appeler, chacune revérifie `is_admin()` / `is_finance_or_admin()` dans son corps et écrit dans `audit_logs`.
- `content_sources` : lisible par le propriétaire et l'admin seulement. L'application passe par `get_content_source()`.
- Admin Next.js : middleware (session + rôle), clé `anon` seulement, actions serveur qui appellent des RPC. Pas de clé `service_role` dans le navigateur.

## Notifications push

La table `push_tokens` et l'enregistrement du jeton côté application sont en place. `send-push` reçoit les `INSERT` de `public.notifications` via un Database Webhooks, lit les jetons de l'utilisateur avec `service_role` et appelle `https://exp.host/--/api/v2/push/send` par lots de 100. Un marqueur dans `notifications.data` rend l'envoi idempotent ; les tickets sont conservés pour une vérification ultérieure des reçus (`getReceipts`, appel planifié toutes les 15 minutes), avec suppression des jetons `DeviceNotRegistered`. Les notifications restent aussi visibles dans l'application (écran Notifications). La délivrance réelle demande les identifiants FCM V1 / APNs dans Expo et un build EAS (Expo Go ne reçoit pas ces pushes).

## Remplacer le fournisseur

Implémenter `PaymentProvider` (`initiate`, `verify`, `parseWebhook`) dans `supabase/functions/_shared/providers.ts`, l'ajouter à `selectProvider()` et positionner `PAYMENT_PROVIDER`. L'adaptateur CinetPay est écrit d'après la documentation publique et n'a pas été testé contre leur sandbox (aucun identifiant disponible).
