# Recette

Résultats d'une exécution réelle de `scripts/verify-all.sh` le 13/12/2026. Les compteurs ci-dessous viennent de cette exécution.

| Suite | Résultat |
|-------|----------|
| SQL (migrations 1 à 5 sur PostgreSQL 19 + simulation Supabase) | 158 réussis, 0 échoué |
| Edge Functions (Deno) | 22 réussis, 0 échoué ; `deno check` propre |
| Mobile : Jest (jest-expo + Testing Library) | 56 réussis, 3 suites |
| Mobile : `tsc --noEmit`, ESLint (0 avertissement), `expo export --platform android` | OK |
| Admin : Vitest | 14 réussis |
| Admin : Playwright (contre un faux Supabase) | 8 réussis |
| Admin : `tsc`, ESLint, `next build` | OK |
| `expo-doctor` | 18/20 ; les 2 contrôles restants exigent api.expo.dev, inaccessible depuis mon environnement |

## Critères d'acceptation

| # | Critère | État | Preuve |
|---|---------|------|--------|
| 1 | Lien YouTube valide accepté, invalide refusé | ✅ | Jest `YouTube (critère 1)` (6 formes valides, 5 invalides). SQL `20_payment_flow.sql` (`extract_youtube_id`, 9 cas) et `10_privileges_rls.sql` : un créateur qui enregistre une URL non YouTube est refusé par la base (« URL YouTube invalide »). |
| 2 | Le catalogue respecte le statut (un brouillon n'apparaît pas) | ✅ | SQL : `catalogue anon : brouillon invisible`, `search_contents : publiés seulement`. La recherche passe par la RPC `search_contents` (SQL : `% littéral ne matche pas tout`, `brouillon introuvable`). |
| 3 | Un utilisateur peut initier un paiement Mobile Money (ligne `payments` en `pending`) | ✅ | SQL `initiation : ok / payments pending / montant = prix de l'offre`. Deno `initiate : succès`. Jest `Checkout … paiement valide`. |
| 4 | Seule une transaction confirmée par le backend active l'abonnement | ✅ | SQL : `NR-a` (insertion d'un abonnement actif refusée), `NR-d` (appel client de `process_payment_webhook` refusé), `paiement pending : lien payant toujours refusé`, puis `abonnement actif` après webhook. Deno : `webhook : le statut annoncé est ignoré`, `secret invalide => 401`. Jest : `le code de l'application ne référence ni payment-webhook, ni mock-confirm, ni service_role`. |
| 5 | Un contenu payant non autorisé ne s'ouvre pas | ✅ | SQL : `anon : lien payant refusé`, `user1 sans abonnement : refusé`, `abonnement expiré : refusé`, `NR-c`. Jest `Lecteur` : écran verrouillé sans autorisation, lecteur seulement avec l'identifiant renvoyé par la RPC. |
| 6 | Le créateur voit ses revenus (brut, commission, net, retraits) ; l'admin voit toutes les transactions | ✅ | SQL : `dashboard : brut 5000 / commission 750 / net 4250`, `admin : voit tous les paiements`, `créateur : voit uniquement ses transactions`. Jest : tests de `BarChart` et de la série. Playwright : tableau de bord admin, retraits, export CSV. |

## Test de non-régression imposé

Un client authentifié tente de : (a) insérer une souscription `active`, (b) modifier son rôle, (c) lire `content_sources` d'un contenu payant, (d) appeler `process_payment_webhook`. Les quatre échouent : `supabase/tests/10_privileges_rls.sql`, lignes `NR-a` à `NR-d`. (b) est testé sur `auth.users.raw_app_meta_data`, où le rôle vit réellement ; il n'existe pas de colonne `profiles.role`.

## Scénario financier

`supabase/tests/20_payment_flow.sql` : paiement de 5 000 XAF, commission 15 % (750), portefeuille créateur +4 250 XAF ; le même webhook rejoué n'ajoute ni commission, ni transaction, ni solde ; un `failed` tardif est ignoré ; retrait de 4 000 XAF → solde disponible 250 XAF ; paiement du retrait → solde en attente 0 ; retrait rejeté → fonds recrédités. Le changement du taux à 20 % s'applique au paiement suivant (net 4 000).

## Ce que ces tests ne prouvent pas

- **Version de PostgreSQL.** Mes tests ont tourné sur PostgreSQL 19 ; votre projet Supabase est en 17. Je n'ai pas pu tester sur 17. Je n'ai utilisé aucune fonctionnalité propre à 19, mais rejouez `scripts/run-sql-tests.sh` sur un PostgreSQL 17 (ou `supabase start`) avant de pousser.
- **Supabase réel.** Les tests SQL tournent sur PostgreSQL avec une simulation minimale de Supabase (`supabase/tests/00_supabase_stub.sql` : rôles, `auth.uid()`, `auth.jwt()`, schéma `storage`). La logique SQL est prouvée ; GoTrue, PostgREST, Realtime et les buckets de stockage ne l'ont pas été. Les migrations n'ont pas été appliquées sur le projet distant.
- **Realtime et `pg_cron`.** Le hook `usePaymentStatus` est écrit (Realtime + sondage toutes les 3 s, délai 120 s) et la logique d'états est testée, mais pas contre un vrai canal Realtime. `pg_cron` n'était pas disponible : la migration le planifie s'il existe, sinon l'Edge Function `expire-subscriptions` est à planifier.
- **Opérateurs réels.** `MockProvider` est testé. `CinetPayProvider` est testé avec un `fetch` simulé et une signature calculée par le test ; aucun appel au vrai sandbox, ni à MTN MoMo / Orange Money.
- **Application sur appareil.** L'export Android (bundle Hermes) réussit, les écrans sont testés avec Testing Library, mais l'application n'a pas été lancée sur un téléphone ni dans un émulateur. Aucun APK n'a été construit (EAS inaccessible d'ici).
- **Admin contre le vrai Supabase.** Playwright utilise `admin-web/e2e/stub-supabase.mjs`. Il vérifie le middleware, les rôles, les actions serveur et l'export CSV, pas la RLS.
- **Fidélité Stitch.** Le dossier Stitch n'a pas été fourni (voir `design-decisions.md`).
- **Types Supabase générés.** `supabase gen types` exige le projet distant ; `src/types/database.ts` reste écrit à la main, aligné sur le schéma testé.
- **Push.** Envoi serveur branché (`send-push`) et testé avec `fetch` simulé, mais pas contre le vrai service Expo ni sur un appareil : la vérification des reçus dépend d'une tâche planifiée à configurer, et la délivrance exige les identifiants FCM V1 / APNs d'un build EAS.
- **Rôle `support`.** Il ouvre Créateurs et Contenus, mais la RLS actuelle ne lui accorde que les lectures publiques ; la modération reste réservée à `admin`.
- **Seed.** `scripts/seed.mjs` n'a pas été exécuté (il appelle l'API d'administration d'un vrai Supabase).

## Rejouer

```bash
export PGHOST=localhost PGPORT=5432 PGUSER=postgres   # un PostgreSQL local jetable
scripts/verify-all.sh
```
