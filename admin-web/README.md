# CREATORS PAY — Administration Web (Next.js)

Cockpit d'administration de la plateforme CREATORS PAY (projet EC INP3286, Licence L3 ISI, Institut Saint Jean).
Cible fonctionnelle : §3.7 « Administration Web » du cahier des charges + Étape 9 du plan d'implémentation.

- **Stack** : Next.js 16 (App Router, Server Components/Actions) · TypeScript strict · Tailwind CSS · Supabase (Auth + PostgreSQL + RPC).
- **Design system** : « Obsidian Kinetic » (fond #131313, violet électrique #7657F6, vert #41DEB0, orange #FFB95F, rouge #FFB4AB ; titres Manrope, chiffres Inter tabulaires) — synchronisé avec `obsidian_kinetic/DESIGN.md` du prototype Stitch.

## Périmètre couvert (rappel du cahier des charges)

| Exigence (§3.7 / Étape 9) | Route | Écritures |
|---|---|---|
| Tableau de bord : utilisateurs, créateurs, abonnements, transactions | `/` | lecture (RPC `admin_dashboard`) |
| Gestion des comptes, suspension/réactivation | `/accounts` | RPC `admin_set_account_suspension` |
| Validation des demandes créateur + suspension de créateurs | `/creators` | RPC `review_creator_request`, `admin_set_creator_status` |
| Modération des contenus | `/contents` | RPC `admin_moderate_content` |
| Modération des signalements | `/reports` | RPC `admin_review_report` |
| Gestion des catégories | `/categories` | RPC `admin_save_category` |
| Consultation des transactions (statuts, simulation en dev) | `/transactions` | RPC `mock-confirm-payment` (edge function, dev seulement) |
| Suivi des retraits / reversements (unitaire + par lot) | `/payouts` | RPC `process_withdrawal` |
| Configuration des commissions / frais / retrait minimum | `/settings` | RPC `admin_set_setting` |
| Journal d'audit | `/audit` | lecture + export CSV |
| Export CSV de toutes les tables opérationnelles | `/api/export/[table]` | lecture |

Rôles gérés : `admin`, `finance`, `support` (claim `app_metadata.role` chez Supabase).
Matrice d'accès : voir `src/lib/roles.ts` (`NAV`) — la barrière réelle reste la **RLS PostgreSQL** ; le middleware et `requireRole()` ne sont qu'une défense en profondeur.

## Prérequis

- **Node.js ≥ 20.9** (Next.js 16). Recommandé : Node 22 LTS. Vérifier : `node -v`.
- npm (≥ 10). Vérifier : `npm -v`.
- Un projet Supabase avec le schéma CREATORS PAY (tables + RPC + RLS + fonction `mock-confirm-payment`).

## Installation

```powershell
# depuis le dossier admin-web (celui qui contient package.json)
npm ci            # installe exactement le lockfile (ou : npm install)

# fichier d'environnement local (jamais commité)
Copy-Item .env.example .env.local
```

Remplir `.env.local` :

```ini
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<clé anon — Settings > API du projet Supabase>
APP_ENV=development            # mettre "production" pour désactiver la simulation de paiement
MOCK_CONFIRM_SECRET=<secret>   # secret de la fonction mock-confirm-payment (dev uniquement)
```

> Aucune clé `service_role` n'apparaît dans ce projet : toutes les requêtes partent de serveurs Next.js avec la clé anon et passent par la RLS et des RPC qui revérifient le rôle. Ne jamais ajouter de clé service_role dans ce code.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement sur http://localhost:3000 |
| `npm run build` | build de production |
| `npm run start` | sert le build de production (port 3000) |
| `npm run typecheck` | `tsc --noEmit` (TypeScript strict) |
| `npm run lint` | ESLint (config `eslint-config-next`, zéro warning toléré) |
| `npm run test` | tests unitaires Vitest (rôles, pagination, CSV, formats) |
| `npm run e2e` | tests Playwright contre un stub Supabase local (`e2e/stub-supabase.mjs`) — nécessite Chrome/Chromium |

## Connexion

Seuls les comptes Supabase avec `app_metadata.role` ∈ {`admin`, `finance`, `support`} peuvent se connecter :
les autres sont déconnectés avec « Ce compte n'a pas accès à l'administration ».
Le rôle détermine la page d'accueil (`admin`/`finance` → tableau de bord ; `support` → créateurs).

## Architecture

```
src/
├─ middleware.ts              garde de session + contrôle de rôle par chemin
├─ app/
│  ├─ login/                  connexion (server action)
│  ├─ auth/signout/           déconnexion
│  ├─ forbidden/              page 403
│  ├─ (dash)/                 espace authentifié
│  │  ├─ page.tsx             tableau de bord (RPC admin_dashboard)
│  │  ├─ actions.ts           TOUTES les écritures → RPC (jamais d'écriture directe)
│  │  ├─ accounts/ creators/ contents/ reports/ categories/
│  │  ├─ transactions/ payouts/ audit/ settings/
│  ├─ api/export/[table]/     export CSV (liste blanche de tables/colonnes/roles)
├─ components/                Sidebar, Flash, UI (Card, Badge, DataTable, FilterBar, BarChart…)
├─ lib/                       session, rôles, requêtes de table (tri/pagination/recherche nettoyés), CSV, formats
└─ globals.css + tailwind.config.ts   jetons « Obsidian Kinetic »
```

Choix de sécurité notables :

- Tri, filtre et pagination **côté serveur** ; colonnes de tri sur liste blanche (anti-injection PostgREST).
- Recherche utilisateur nettoyée (`%`, `,`, `(`, `)` retirés) avant `ilike`.
- Export CSV : RFC 4180 + neutralisation des formules Excel (`=`, `+`, `-`, `@`).
- Simulation de paiement **désactivée** si `APP_ENV=production` ou secret absent.
- En-têtes de sécurité (X-Frame-Options, nosniff, Referrer-Policy) dans `next.config.mjs`.
- Polices auto-hébergées (`@fontsource-variable`), aucun appel Google Fonts.

## Tests

- **Unitaires** : `npm run test` — rôles et permissions, sanitisation des requêtes, pagination, échappement CSV, formats XAF.
- **E2E** : `npm run e2e` — monte un faux serveur Supabase (Auth + RPC + REST) sur le port 54399, puis lance `next start` sur 3100 ; vérifie redirections, messages d'erreur, isolation des rôles (finance sans `/settings`), appel réel de `process_withdrawal`, export CSV et absence de toute clé service_role dans le HTML servi.

## Dépannage (Windows / PowerShell)

| Symptôme | Cause | Correction |
|---|---|---|
| `'next' n'est pas reconnu…` | dépendances non installées (`node_modules` absent) | exécuter `npm ci` **avant** `npm run dev` |
| `ERR! Unsupported engine` / `engine "node": ">=20.9"` | version Node trop ancienne | installer Node 22 LTS puis rouvrir le terminal |
| Page de login boucle / « Tableau de bord indisponible » | `.env.local` absent ou URL/clé Supabase erronée | vérifier `NEXT_PUBLIC_SUPABASE_URL` et la clé anon |
| Aucun compte ne peut se connecter | rôle absent dans `app_metadata` | ajouter le claim `role` (admin/finance/support) côté Supabase |
| « Opération impossible » sur une action | RPC absente ou RLS qui refuse | déployer les migrations SQL du projet avant d'utiliser l'admin |

## Livraison

Audit + corrections de cette version : suppression du dossier racine `app/` vide (conflit App Router), recherche fonctionnelle sur `/payouts` (référence, moyen, créateur), filtre Actif/Suspendu sur `/accounts`, nettoyage du hack `PAGE_SIZE` sur `/creators`.
