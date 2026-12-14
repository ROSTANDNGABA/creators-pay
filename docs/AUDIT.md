# Audit de l'existant (Phase 0)

Date : 13/12/2026. Périmètre : `supabase/` (3 migrations, 3 Edge Functions) et `src/` (application Expo, 5 638 lignes TS/TSX). Le dossier `admin-web/` reçu ne contenait que des répertoires vides.

## Ce qui était déjà bon

- Schéma complet et cohérent (17 tables, RLS activée partout, enums, index).
- `get_content_source()` : lien YouTube servi seulement si gratuit, abonné actif, propriétaire ou admin.
- `process_payment_webhook()` verrouille la ligne (`FOR UPDATE`) et ignore un paiement déjà réussi.
- Rôles dans `app_metadata` du JWT, lus par `is_admin()` / `is_finance_or_admin()`.
- Client Supabase avec stockage sécurisé (`expo-secure-store`) et flux PKCE.

## Défauts trouvés, par gravité

| # | Gravité | Constat | Correction |
|---|---------|---------|------------|
| 1 | Critique | `process_payment_webhook` et `expire_overdue_subscriptions` étaient exécutables par `PUBLIC`/`anon` (aucun `REVOKE`). Un utilisateur pouvait s'activer un abonnement gratuit en appelant la RPC. Le taux de commission était un paramètre de l'appelant. | Migration 4 : `REVOKE ALL` sur toutes les fonctions puis `GRANT` minimal. Webhook réservé à `service_role`, taux lu dans `platform_settings` côté SQL. |
| 2 | Critique | Le mobile appelait `payment-webhook` (`simulateMockPaymentWebhook`) et affichait un bouton « Simuler la confirmation serveur ». Le client confirmait donc ses propres paiements. | Fonction supprimée. Un test Jest vérifie qu'aucun fichier de `src/` ne référence `payment-webhook`, `mock-confirm` ou `service_role`. |
| 3 | Critique | `payment-webhook` n'exigeait aucune authentification si `ALLOW_MOCK_WEBHOOK=true` et si le secret était absent. | Réécriture : secret ou signature obligatoire, puis re-vérification du statut auprès du fournisseur. Sans secret configuré, tout est refusé. |
| 4 | Élevée | Un paiement `failed` ou `cancelled` pouvait repasser en `succeeded`. | Le SQL ne traite que les paiements `pending`. Un webhook tardif contradictoire est ignoré et tracé dans `audit_logs`. |
| 5 | Élevée | Aucune validation du numéro, aucune garde anti-doublon, aucune limite de tentatives. | `create_pending_payment()` : numéro camerounais, offre active et créateur approuvé, réutilisation d'un paiement `pending` récent, 5 tentatives par 10 minutes, clé d'idempotence. |
| 6 | Élevée | Écritures client trop larges (`UPDATE` sur toutes les colonnes de `profiles`, `contents`, etc.). | `REVOKE` des tables puis `GRANT` par colonne. `status` d'un signalement, `creator_id`, `published_at` ne sont plus modifiables par le client. |
| 7 | Moyenne | Recherche : `.or('title.ilike.%…%')` avec le texte brut de l'utilisateur (injection de filtre PostgREST, `%` et `,` non échappés). | RPC `search_contents` (plein texte français + sous-chaîne, caractères échappés), index GIN. |
| 8 | Moyenne | `request_creator_withdrawal` ne validait ni la méthode ni le numéro ; plafond de demandes ouvertes absent. | Validation SQL, minimum lu dans `platform_settings`, 3 demandes ouvertes maximum. |
| 9 | Moyenne | `process_withdrawal` : transitions d'état incomplètes (payer un retrait non approuvé, solde en attente incohérent). | Machine à états stricte, contrôle du solde en attente. |
| 10 | Moyenne | Pas d'expiration planifiée des abonnements, ni des paiements restés `pending`. | `expire_overdue_subscriptions()` + `expire_stale_payments()` ; `pg_cron` si disponible, sinon Edge Function `expire-subscriptions`. |
| 11 | Moyenne | Un créateur pouvait republier un contenu rejeté par la modération. | Trigger `contents_guard`. |
| 12 | Faible | Téléphone absent du profil, aucune suspension de compte, aucune notification d'expiration. | `private_profiles`, `account_flags`, notifications automatiques. |
| 13 | Faible | `profiles` lisible par tous : acceptable (nom, avatar, bio), mais le téléphone est resté en dehors. | Téléphone dans `private_profiles` (propriétaire et admin). |

## Mobile : constat

- Thème clair, 300+ couleurs codées en dur (76 × `#2563EB`, 57 × `#FFFFFF`, …).
- Dossiers vides (`components/`, `constants/`, `features/*`, `hooks/`, `interfaces/`, `app/profile/`, `app/subscriptions/`), `testSupabase.ts` mort, `(tabs)/profile.tsx` réduit à un re-export.
- Aucun `package.json`, `app.json`, `tsconfig`, `babel` ni test. Pas d'onboarding, pas de garde par rôle, pas de Realtime, pas de reçu.

## Écarts entre le prompt et le dépôt

- Le rôle est dans `app_metadata` du JWT, pas dans une colonne `profiles.role`. Choix conservé (non modifiable par le client, contrairement à une colonne). Documenté ici.
- Le prompt parle de `get_content_url` : la fonction existante s'appelle `get_content_source` et renvoie aussi l'identifiant YouTube. Conservée.
- Le dossier Stitch (24 écrans, `DESIGN.md`, `screen.png`, `code.html`) et le PDF de plan de travail n'ont pas été fournis. Voir `docs/design-decisions.md`.
- Les `package.json`, `tailwind.config.js`, `requirements.txt` et `manage.py` joints appartenaient à un autre projet (Kora). Ils n'ont pas été utilisés.

## Décision assumée

Un créateur approuvé peut publier lui-même ses contenus (statut `published`), sans file de validation préalable. La modération se fait après coup : signalements, `admin_moderate_content`, et blocage de la republication d'un contenu rejeté. Si vous voulez une validation avant publication, il suffit de refuser `published` dans le `GRANT`/la policy et de passer par `pending_review`.
