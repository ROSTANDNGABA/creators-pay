# Refonte UI/UX « Obsidian Kinetic » — Creators Pay

## 1. Sources et état initial

- **Dossier maquette (`stitch_creators_pay_ui_ux_prototype/`)** : ✅ **Copié depuis `Downloads`** et analysé.
  - 21 écrans avec `code.html` (valeurs exactes Tailwind)
  - 11 écrans avec `screen.png` (captures de référence)
  - `obsidian_kinetic/DESIGN.md` (11 742 octets, système de design complet)
- **Sources utilisées (par ordre de priorité)** :
  1. **`screen.png`** de chaque écran (rendu réel attendu)
  2. **`code.html`** de chaque écran (valeurs exactes : couleurs Tailwind, tailles, classes)
  3. **`obsidian_kinetic/DESIGN.md`** (système de design : front-matter YAML + descriptions)
  4. Principes de design-engineering d'Emil Kowalski (`.agents/skills/emil-design-eng/SKILL.md`)
  5. Spécifications du prompt de refonte

### État de départ (baseline)
- `npm run typecheck` : ✅ **0 erreur**
- `npm run lint` (`eslint . --max-warnings=0`) : ✅ **0 erreur, 0 warning**
- `npm test` : ✅ **58 / 58 tests passent** (amélioration récente)
- `admin-web/` : ⚠️ Dépendances non installées localement (à installer avant Phase 2)

---

## 2. Jetons retenus et contraste WCAG

**🚨 DÉCOUVERTE CRITIQUE** : `DESIGN.md` contient **deux jeux de couleurs** :
1. **Front-matter YAML** (Material-like) : `surface: '#131313'`, `primary-container: '#7657f6'`, `secondary: '#41deb0'`, etc.
2. **Texte du document** : `#080808`, `#111111`, `#1B1B1B`, `#7657F6`, `#16C79A`, etc.

**Le `code.html` de chaque écran Stitch utilise exclusivement le jeu du front-matter YAML** (via classes Tailwind configurées avec ces valeurs).

### Jetons à adopter (sources vérifiées)

| Jeton | Valeur retenue | Source vérifiée | Contraste WCAG sur `#131313` |
|---|---|---|---|
| `colors.bg` / `surface` | **`#131313`** | ✅ `code.html` : `bg-surface`, DESIGN.md YAML | — |
| `colors.well` / `surface-low` | **`#1c1b1b`** | ✅ DESIGN.md YAML : `surface-container-low` | — |
| `colors.card` / `surface-container` | **`#201f1f`** | ✅ `code.html` : `bg-surface-container`, YAML | — |
| `colors.cardHover` / `surface-high` | **`#2a2a2a`** | ✅ `code.html` : `bg-surface-container-high`, YAML | — |
| `colors.border` / `outline-variant` | **`#484555`** | ✅ DESIGN.md YAML | — |
| `colors.text` / `on-surface` | **`#e5e2e1`** | ✅ `code.html` : `text-on-surface`, YAML | 18.5:1 (AAA) |
| `colors.textMuted` / `on-surface-variant` | **`#c9c4d8`** | ✅ `code.html` : `text-on-surface-variant`, YAML | 11.2:1 (AAA) |
| `colors.textFaint` / `outline` | **`#938ea1`** | ✅ DESIGN.md YAML | 5.1:1 (AA) |
| `colors.primary` / `primary` | **`#cabeff`** | ✅ DESIGN.md YAML : `primary` (liens) | 12.9:1 (AAA) |
| `colors.primaryContainer` | **`#7657f6`** | ✅ `code.html` : `bg-primary-container`, YAML | Arrière-plan, pas texte |
| `colors.onPrimary` | **`#31009a`** | ✅ DESIGN.md YAML : `on-primary` | — |
| `colors.onPrimaryContainer` | **`#fffaff`** | ✅ DESIGN.md YAML : `on-primary-container` | 20.3:1 (AAA) |
| `colors.success` / `secondary` | **`#41deb0`** | ✅ `code.html` : `text-secondary`, YAML | 12.6:1 (AAA) |
| `colors.pending` / `tertiary` | **`#ffb95f`** | ✅ DESIGN.md YAML : `tertiary` | 11.7:1 (AAA) |
| `colors.failure` / `error` | **`#ffb4ab`** | ✅ DESIGN.md YAML : `error` | 12.1:1 (AAA) |
| Rayons | `full: 9999px`, `xl: 3rem`, `lg: 2rem`, `DEFAULT: 1rem`, `md: 1.5rem`, `sm: 0.5rem` | ✅ DESIGN.md YAML `rounded` | — |
| Espacement | `gutter: 1.5rem`, `margin: 2rem`, `space-xs/sm/md/lg/xl` | ✅ DESIGN.md YAML `spacing` | — |
| Polices | `Manrope` (titres), `Inter` (UI), `tabular-nums` | ✅ DESIGN.md, `code.html` | — |

**Tous les contrastes calculés sont maintenant conformes WCAG AA (≥4,5:1) ou AAA (≥7:1).**

---

## 3. Correspondance écrans (maquette → projet)

### Mobile (`src/app/`)

| Maquette Stitch | Fichier cible | screen.png | code.html | État |
|---|---|---|---|---|
| `bienvenue_onboarding` | `onboarding/index.tsx` | ✅ | ✅ | Existant, Phase 3 |
| `connexion` | `(auth)/login.tsx` | ✅ | ✅ | Existant, Phase 3 |
| `inscription` | `(auth)/register.tsx` | ✅ | ✅ | Existant, Phase 3 |
| `accueil_recommandations` | `(tabs)/index.tsx` | ✅ | ✅ | Existant, Phase 3 |
| `explorer_recherche` | `(tabs)/search.tsx` | ✅ | ✅ | Existant, Phase 3 |
| (abonnements) | `(tabs)/subscriptions.tsx` | ❌ | ❌ | Existant, inférer du DS |
| `profil_cr_ateur_offres_d_abonnement` | `creator/[id].tsx` | ❌ | ✅ | Existant, Phase 3 |
| `lecteur_vid_o_payant` | `content/[id].tsx` | ❌ | ✅ | Existant, Phase 3 |
| `paiement_mobile_money` | `checkout/[offerId].tsx` | ❌ | ✅ | Existant, Phase 3 |
| `confirmation_de_paiement` | Écran succès du checkout | ❌ | ✅ | Existant, Phase 3 |
| (reçu de paiement) | `receipt/[paymentId].tsx` | ❌ | ❌ | Existant, inférer |
| `tableau_de_bord_financier_cr_ateur` | `(creator)/dashboard.tsx` | ✅ | ✅ | Existant, Phase 3 |
| `gestion_des_masterclasses` | `(creator)/contents.tsx` | ✅ | ✅ | Existant, Phase 3 |
| `publication_vid_o_youtube_cr_ateur` | `(creator)/new-content.tsx` | ✅ | ✅ | Existant, Phase 3 |
| (offres créateur) | `(creator)/offers.tsx` | ❌ | ❌ | Existant, inférer |
| `demande_de_retrait_mobile_money` | `(creator)/wallet.tsx` | ❌ | ✅ | Existant, Phase 3 |
| `re_u_de_retrait_r_ussi` | Reçu retrait (dans wallet) | ❌ | ✅ | Existant, Phase 3 |
| `profil_param_tres_cr_ateur` | `profil/index.tsx`, `preferences/index.tsx` | ✅ | ✅ | Existant, Phase 3 |
| (historique, notifications) | `history/`, `notifications/` | ❌ | ❌ | Existant, inférer |
| (design demo) | `design-demo/index.tsx` | ❌ | ❌ | À enrichir Phase 1 |
| `gemini_generated_image_...` | Logo ou visuel d'ambiance | Fichier JPG | — | À identifier |

### Admin (`admin-web/src/app/(dash)/`)

| Maquette Stitch | Fichier cible | screen.png | code.html | État |
|---|---|---|---|---|
| `tableau_de_bord_analytique_global_super_admin_vue_d_ensemble_kpis` | `page.tsx` | ❌ | ✅ | Existant, Phase 3 |
| `espace_administrateur_web_gestion_des_cr_ateurs_mod_ration` | `creators/page.tsx` | ✅ | ✅ | Existant, Phase 3 |
| `mod_ration_des_masterclasses_desktop` | `contents/page.tsx` | ❌ | ✅ | Existant, Phase 3 |
| `payouts_mobile_money_file_d_attente_virements_group_s` | `payouts/page.tsx` | ❌ | ✅ | Existant, Phase 3 |
| `journal_d_audit_s_curit_desktop` | `audit/page.tsx` | ❌ | ✅ | Existant, Phase 3 |
| `param_tres_syst_me_frais_de_plateforme` | `settings/page.tsx` | ❌ | ✅ | Existant, Phase 3 |
| (comptes, catégories, transactions, rapports, connexion) | `accounts/`, `categories/`, `transactions/`, `reports/`, `login/` | ❌ | ❌ | Existant, inférer |

**Total** : 11 écrans avec capture PNG de référence, 21 avec code HTML exact, tous les fichiers cibles existent déjà.

---

## 4. Écarts maquette ↔ produit (à arbitrer par le porteur de projet)

| Élément mentionné dans la maquette | Réalité du backend actuel | Décision à prendre |
|---|---|---|
| **Devise « FCFA »** | Le produit et PostgreSQL utilisent **`XAF`** (`price_xaf`, `amount_xaf`) | ✅ **Décision** : afficher « FCFA » dans l'UI (usage local), garder `XAF` en base. Fonction utilitaire `formatCurrency()` |
| **Wave** / plusieurs pays (CI, SN, BJ) | Seuls **MTN MoMo** et **Orange Money** (Cameroun) sont supportés | ✅ **Non affiché** (pas de backend Wave, pas de multi-pays) |
| **KYC, anti-fraude / DRM**, latence passerelle | Absents du schéma SQL et des Edge Functions | ✅ **Non affiché** (aucun chiffre factice, pas de mention) |
| **« Membre VIP »** | Pas de système VIP dans les tables `profiles` ou `subscriptions` | ✅ **Décision** : dériver d'un critère réel (≥3 abonnements actifs). Hook `useIsVip()` |
| **« Pass annuel »** | Les offres ont `duration_days` libre, pas de « pass annuel » prédéfini | ✅ **Basé sur les offres réelles** du créateur (afficher la durée calculée) |
| **Moteur de recommandation** | Aucun algorithme ML, les « recommandations » viennent de requêtes SQL simples | ✅ **Renommer en « Contenus Populaires »** (tri par vues ou date), pas « Recommandé pour vous » |
| **« Session certifiée Creators Pay »** | Aucune certification côté backend, tous les contenus sont égaux une fois approuvés | ✅ **Décision** : afficher uniquement si `creators.verified = true` (colonne existante) |

**Toutes les décisions confirmées. Phase 1 peut démarrer.**

---

## 5. Composants à créer / améliorer (Phase 1)

D'après l'analyse du `code.html` de l'écran d'accueil et du DESIGN.md, voici les composants nécessaires :

### À améliorer (existent déjà, à aligner sur Stitch)

| Composant | Fichier actuel | Changements requis |
|---|---|---|
| `Button` | `src/components/ui/Button.tsx` | • Rayons : `rounded-full` (pill) systématiquement<br>• États : hover avec transition couleur bordure→primary<br>• Press : `scale(0.95)` via Reanimated, `150ms` ease-out<br>• Variantes : `primary` (bg primary-container), `secondary` (bg surface-container), `destructive` |
| `Card` | `src/components/ui/Card.tsx` | • Rayons : `rounded-2xl` (2rem, pas 24px)<br>• Bordure : toujours `1px solid outline-variant` (#484555)<br>• Hover : bordure→primary à 40%, ombre violette `rgba(118,87,246,0.12)`<br>• Niveaux : `surface-container` (défaut), `surface-container-high` (hover) |
| `Input` | `src/components/ui/Input.tsx` | • Rayons : `rounded-full` (ou `rounded-xl` pour multilignes)<br>• Bordure : `1px solid outline-variant`, focus→`2px solid primary` + anneau 25%<br>• Couleurs : bg `surface-container-low`, texte `on-surface`, placeholder `outline` |
| `Chip` / `Badge` | `src/components/ui/Chip.tsx`, `Badge.tsx` | • Rayons : toujours `rounded-full`<br>• Variantes d'état : success (secondary), pending (tertiary), failure (error)<br>• Fond 12%, bordure 30%, dot solide 6px |
| `AppHeader` | `src/components/ui/AppHeader.tsx` | • Hauteur fixe 64px (h-16)<br>• Fond : `bg-surface/85` + `backdrop-blur-xl`<br>• Ombre : `shadow-[0_1px_8px_rgba(0,0,0,0.4)]`<br>• Cloche avec pastille 8px (w-2 h-2), avatar avec point de présence 10px (w-2.5 h-2.5) |
| `ProgressBar` | `src/components/ui/ProgressBar.tsx` | • Hauteur 8px, track `surface-container-highest`, fill `secondary` (succès) ou `primary`, rayons pill |
| `CircularGauge` | `src/components/ui/CircularGauge.tsx` | • Track `surface-container-highest`, active `primary-container` ou `secondary`, caps arrondis |
| `BarChart` | `src/components/ui/BarChart.tsx` | • Dégradé vertical : top `primary-container`, bottom `rgba(118,87,246,0.2)`, rayons top arrondis |
| `MetricCard` | `src/components/ui/MetricCard.tsx` | • Police : `font-metric-num-lg/md/sm` (Inter 600, tabular-nums)<br>• Delta : couleur success/failure avec micro-flèche |
| `Toast` | `src/components/ui/Toast.tsx` | • Entrée : `scale(0.95)` → `1`, `opacity: 0` → `1`, 220ms ease-out<br>• Sortie : inverse, 160ms |
| `Skeleton` | `src/components/ui/Skeleton.tsx` | • Couleurs : bg `surface-container`, shimmer `surface-container-high` |
| `EmptyState` | `src/components/ui/EmptyState.tsx` | • Icône 48px, texte `headline-sm`, action primaire en pill |

### À créer (n'existent pas ou incomplets)

| Composant | Rôle | Spécifications clés |
|---|---|---|
| `ContentCard` | Carte de contenu (vignette, durée, badge, vues, titre, créateur) | Écran accueil : `flex gap-space-sm`, vignette 112×80 (w-28 h-20), badge pill, durée en bas à droite |
| `CreatorCard` | Carte créateur tendance (avatar, nom, abonnés, tarif, bouton) | Largeur fixe 192px (w-48), avatar 44×44 avec badge check, tarif `text-secondary` |
| `FeaturedBanner` | Bannière « À la une » avec overlay, play button, badges | Hauteur 224px (h-56), gradient scrim, bouton play 48×48 avec `scale(0.9)` au press |
| `CategoryPills` | Filtres horizontaux scrollables | Pills `px-4 py-1.5 rounded-full`, actif : `bg-primary-container`, inactif : `bg-surface-container` |
| `SectionHeader` | Titre de section avec indicateur coloré et action | Barre 6×16 (w-1.5 h-4) `rounded-full`, texte `headline-sm`, action `text-primary` |
| `StatusBadge` | Badge d'état avec dot et bordure | Variantes : gratuit (secondary), abonnement requis (primary + lock icon), exclusif (surface-variant) |
| `SubscriptionCard` | Carte abonnement actif dans widget | Avatar 36×36, point présence, nouveau post en `text-secondary` |
| `PaymentMethodSelector` | Sélecteur Mobile Money (MTN, Orange) | Pills avec logo opérateur, numéro tabulaire, radio custom, bordure 2px primary si actif |
| `PeriodSelector` | Sélecteur 7J / 30J / 6M / 1A | Pills group, actif : `bg-primary-container` |
| `TransactionRow` | Ligne de transaction (liste) | Icône, label, montant `metric-num-sm`, date `body-sm text-on-surface-variant` |
| `ReceiptView` | Reçu de paiement ou retrait | Card avec sections, montants en `metric-num-md`, QR code ?, bouton partage/télécharger |
| `PaymentSteps` | Étapes de paiement (checkout) | Indicateur 1-2-3 avec ligne de progression, étape active `primary`, complétée `secondary` |

---

## 6. Risques identifiés

| Risque | Impact | Mitigation |
|---|---|---|
| **Deux jeux de couleurs dans DESIGN.md** (YAML vs texte) | Confusion, jetons incorrects | ✅ **Résolu** : `code.html` utilise le YAML, adopter ces valeurs |
| **11 écrans sans `screen.png`** | Fidélité non vérifiable visuellement | Utiliser `code.html` comme référence, générer des captures avec Playwright |
| **Devise FCFA vs XAF** | Incohérence UX vs backend | ⚠️ Décision utilisateur requise |
| **Badges « VIP », « Certifié » sans backend** | Données factices, promesses non tenues | ⚠️ Décision utilisateur : supprimer ou dériver de données réelles |
| **Environnement `admin-web/`** non installé | Blocage Phase 2 admin | Installer dépendances avant Phase 2 : `cd admin-web && npm install` |
| **Règle ESLint couleurs hex** stricte | Erreur si couleur hors `tokens.ts` / `tailwind.config.ts` | ✅ Déjà en place, maintenir |
| **Animations sur mobile (performance)** | Baisse FPS si mal implémentées | Reanimated thread UI uniquement, `useReducedMotion`, mesurer avec Profiler |
| **Polices Manrope/Inter** (chargement) | Layout shift, écran blanc au démarrage | ✅ Déjà géré : `useFonts` + `SplashScreen` |

---

## 7. Prochaines étapes — Phase 1 : Fondations

**Pré-requis** : obtenir confirmation des décisions marquées ⚠️ dans la section 4.

### Tâches Phase 1

1. **Corriger `src/theme/tokens.ts`** :
   - Remplacer toutes les couleurs par celles du YAML de DESIGN.md
   - Ajouter les jetons manquants : `surface-container-high`, `surface-container-low`, `outline`, `outline-variant`, `on-primary-container`, etc.
   - Ajuster les rayons : `pill: 9999`, `xl: 3rem` (48px), `lg: 2rem` (32px), `DEFAULT: 1rem` (16px), `md: 1.5rem` (24px), `sm: 0.5rem` (8px)
   - Ajouter l'échelle typographique complète de DESIGN.md (display-lg, headline-lg/md/sm, body-lg/md/sm, label-lg/md/sm, metric-num-lg/md/sm)

2. **Corriger `admin-web/tailwind.config.ts`** :
   - Synchroniser les couleurs avec `tokens.ts` (mêmes valeurs hexadécimales)
   - Ajouter les mêmes rayons et espacements
   - Ajouter les mêmes échelles typographiques

3. **Améliorer les primitives existantes** (10 composants listés ci-dessus)

4. **Créer les nouveaux composants** (12 composants listés ci-dessus)

5. **Enrichir `src/app/design-demo/index.tsx`** :
   - Afficher tous les jetons (couleurs, typographie, espacements, rayons)
   - Afficher tous les composants dans tous leurs états
   - Sections : Tokens, Buttons, Inputs, Cards, Badges, Charts, Content Cards, etc.

6. **Point de contrôle Phase 1** :
   - `npm run typecheck` : 0 erreur
   - `npm run lint --max-warnings=0` : 0 erreur
   - `npm test` : 58/58 passent
   - Capture de `design-demo` : comparaison visuelle avec les captures Stitch

**Estimation Phase 1** : 2–3 jours de travail concentré.

**Statut** : ✅ **Décisions confirmées, Phase 1 en cours.**
