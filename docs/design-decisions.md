# Décisions de design

## Source des jetons

Le dossier `stitch_creators_pay_ui_ux_prototype/` (`DESIGN.md`, `code.html`, `screen.png`) n'a pas été transmis. Les jetons viennent donc **uniquement du texte du prompt d'ingénierie** :

| Rôle | Valeur |
|------|--------|
| Fond / puits / carte | `#080808` / `#111111` / `#1B1B1B` |
| Bordure | `#303030`, 1 px |
| Texte | `#FFFFFF` / `#A5A5A5` / `#666666` |
| Primaire | `#7657F6`, anneau de focus 2 px à 25 % |
| Succès / attente / échec | `#16C79A` / `#F59E0B` / `#EF4444`, pastille fond 12 %, bordure 30 % |
| Rayons | pilule 9999, cartes 24, modales 32, champ multi-ligne 12, barre 8 |
| Polices | Manrope (titres), Inter (interface), chiffres `tnum, cv05, zero` |

Le prompt signale deux jeux de valeurs dans `DESIGN.md` (type Material clair et `#131313` / `#080808`) et demande de privilégier le texte et `code.html`. Faute de ces fichiers, j'ai suivi les valeurs écrites dans le prompt (`#080808`) et je n'ai pas pu vérifier l'écart avec `code.html`.

**Fidélité visuelle non vérifiée.** Aucune capture de référence n'était disponible : « fidèle à Stitch » n'est pas démontré. Les 24 écrans Stitch n'ont pas pu être comparés un par un. À faire par vous une fois le dossier récupéré : comparer chaque écran avec `screen.png`, ajuster `src/theme/tokens.ts` (mobile) et `admin-web/tailwind.config.ts` (admin), qui sont les deux seuls endroits où vivent les couleurs.

## Garde-fous

- Mobile : une règle ESLint interdit toute couleur hexadécimale hors `src/theme/`. Un test Jest vérifie les valeurs des jetons.
- Admin : mêmes valeurs dans `tailwind.config.ts`, polices auto-hébergées (`@fontsource-variable`) pour que le build ne dépende pas de Google Fonts.
- Contraste (calculé, WCAG) : blanc 20,0:1 sur `#080808` ; `#A5A5A5` 8,1:1 (7,0:1 sur carte) ; succès 9,2:1, attente 9,3:1, échec 5,3:1 (4,6:1 sur carte). **Deux écarts avec AA (4,5:1)** : `#666666` fait 3,5:1 sur le fond et 3,0:1 sur carte, et le violet `#7657F6` utilisé comme texte (liens, étiquettes) fait 4,3:1 sur le fond et 3,7:1 sur carte. Le texte blanc sur bouton violet fait 4,7:1, conforme. Ces deux couleurs viennent des jetons imposés ; `#666666` n'est employé que pour des indications tertiaires (axes de graphique, aides). Si vous voulez la conformité stricte, éclaircir ces deux valeurs dans `tokens.ts`.
- Zones tactiles ≥ 44 px (constante `minTouch`, testée sur `Button`).
- Navigation mobile : barre flottante en pilule. Admin : dock de 280 px au-delà de 1280 px, rail de 72 px sur tablette. La grille 12 colonnes / max 1440 px est approchée avec `max-w-page` et les grilles Tailwind.
