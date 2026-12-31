# Creators Pay

Plateforme d'abonnement à des créateurs de contenu (liens YouTube) avec paiement Mobile Money (MTN MoMo, Orange Money), pour le Cameroun. Montants en XAF, interface en français.

- `src/` : application mobile Expo + React Native + TypeScript (expo-router, React Query, Zustand)
- `admin-web/` : administration Next.js (App Router, Tailwind, `@supabase/ssr`)
- `supabase/` : migrations SQL, Edge Functions (Deno), tests SQL et Deno
- `scripts/` : tests, seed, confirmation de paiement de test
- `docs/` : AUDIT, ARCHITECTURE, RECETTE, design-decisions, DEMO

## Installation (environ 10 minutes)

Prérequis : Node 22, un PostgreSQL local jetable (ou Docker pour `supabase start`), Deno 2, Supabase CLI.

```bash
# 1. Mobile
npm install --legacy-peer-deps
cp .env.example .env            # URL et clé anon de votre projet Supabase
npm start                       # puis « a » (Android) ou scanner le QR code

# 2. Administration
cd admin-web
npm install
cp .env.example .env.local      # même URL et clé anon ; APP_ENV=development
npm run dev                     # http://localhost:3000
```

Un compte admin s'obtient en posant `{"role":"admin"}` dans `app_metadata` (voir « Base de données »). Aucun secret n'est dans le dépôt : `.env`, `.env.local` et `supabase/functions/.env` sont ignorés par git, seuls les `.env.example` sont versionnés.

## Base de données

Les migrations existantes ne sont jamais modifiées ; deux ont été ajoutées :

- `20261213090000_phase1_security_and_payments.sql` : REVOKE/GRANT, RPC de paiement, retraits, administration, expirations
- `20261213100000_push_tokens.sql`

**D'abord en local**, sur une base vierge :

```bash
supabase start && supabase db reset        # applique toutes les migrations
# ou, sans Docker :
PGHOST=localhost PGPORT=5432 PGUSER=postgres scripts/run-sql-tests.sh
```

**Puis sur le projet distant** (ref `vasjxvnvnwurelnradab`). La migration 4 retire des droits par défaut : faites une sauvegarde avant (`supabase db dump -f backup.sql`), vérifiez sur une branche si possible.

```bash
supabase login
supabase link --project-ref vasjxvnvnwurelnradab
supabase db push
```

Donner le rôle admin (SQL Editor du tableau de bord Supabase) :

```sql
update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = 'vous@exemple.com';
```

Rôles possibles : `admin`, `finance`, `support`. L'utilisateur doit se reconnecter pour que le JWT soit mis à jour.

## Edge Functions

```bash
cp supabase/functions/.env.example supabase/functions/.env   # remplir les secrets (32 caractères minimum)
supabase secrets set --env-file supabase/functions/.env
supabase functions deploy initiate-payment payment-webhook mock-confirm-payment expire-subscriptions request-withdrawal send-push
```

- En **développement** : `PAYMENT_PROVIDER=mock`, `APP_ENV=development`. Après un paiement lancé depuis l'application, confirmez-le avec `scripts/mock-confirm.sh <référence> succeeded` ou avec le bouton « Simuler » de la page Transactions de l'admin.
- En **production** : `APP_ENV=production` désactive `mock-confirm-payment` et le fournisseur `mock`. Choisir `PAYMENT_PROVIDER=cinetpay` ou `campay` (démo d'abord) et configurer `PAYMENT_NOTIFY_URL`.
- Expiration automatique : si `pg_cron` est activé sur le projet (Database > Extensions), la migration planifie tout toute seule. Sinon, planifiez un appel POST toutes les 15 minutes sur `/functions/v1/expire-subscriptions` avec l'en-tête `x-cron-secret`.

### Notifications push

1. Définir `PUSH_WEBHOOK_SECRET` (32 caractères minimum) avec les autres secrets, puis déployer `send-push`.
2. Dans Supabase > Database > Webhooks, créer un webhook sur `public.notifications`, événement `INSERT`, endpoint `https://<ref>.supabase.co/functions/v1/send-push`, en-tête `x-webhook-secret: <PUSH_WEBHOOK_SECRET>`.
3. Planifier un second appel POST toutes les 15 minutes sur `https://<ref>.supabase.co/functions/v1/send-push` avec l'en-tête `x-cron-secret: <CRON_SECRET>` et le corps `{"kind":"receipt-check"}` : il vérifie les reçus Expo et retire les jetons `DeviceNotRegistered`.
4. La sécurité push d'Expo est désactivée par défaut. Si elle est activée dans le dashboard Expo, ajouter le secret `EXPO_ACCESS_TOKEN`.

Sans webhook, les notifications restent visibles dans l'application mais aucun push n'est envoyé. La délivrance sur appareil exige les identifiants FCM V1 / APNs configurés dans Expo (build EAS, pas Expo Go).

## Données de démonstration

```bash
SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<clé> node scripts/seed.mjs
```

Crée `admin@`, `finance@`, `createur@`, `utilisateur@creatorspay.test` (mot de passe affiché par le script), une chaîne créateur approuvée, 3 contenus et une offre à 5 000 XAF. À ne jamais lancer en production.

## Tests et qualité

```bash
scripts/verify-all.sh        # tout : tsc, ESLint, Jest, SQL, Deno, Vitest, next build, Playwright, expo export
```

Détail et limites : `docs/RECETTE.md`.

## Construire l'APK (EAS)

```bash
npm i -g eas-cli && eas login
eas init                                  # crée le projet EAS et son identifiant
eas secret:create --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co
eas secret:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <clé anon>
eas build --platform android --profile preview     # APK installable
```

Le fichier `app.json` contient le `package` Android `cm.creatorspay.app`. Les notifications push demandent l'identifiant de projet EAS (`extra.eas.projectId`, ajouté par `eas init`).

## Règles de sécurité à retenir

1. Le client ne confirme jamais un paiement : l'activation d'un abonnement ne passe que par `process_payment_webhook`, réservé à `service_role`.
2. Le lien YouTube d'un contenu payant n'est servi que par `get_content_source`.
3. Pas de clé `service_role` dans le mobile ni dans le navigateur.
4. `ALLOW_MOCK_WEBHOOK` n'existe plus ; `mock-confirm-payment` est refusée si `APP_ENV=production`.
