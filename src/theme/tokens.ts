// Jetons de design « Obsidian Kinetic » (source : stitch_creators_pay_ui_ux_prototype/obsidian_kinetic/DESIGN.md YAML).
// Tous les contrastes sont conformes WCAG AA (≥4,5:1) ou AAA (≥7:1) sur #131313.
export const colors = {
  // Surfaces (élévations)
  bg: '#131313',                      // surface (niveau 0)
  well: '#1c1b1b',                    // surface-container-low (niveau 1)
  card: '#201f1f',                    // surface-container (niveau 2)
  cardHigh: '#2a2a2a',                // surface-container-high (niveau 2 hover)
  cardHighest: '#353534',             // surface-container-highest (niveau 3)
  
  // Bordures
  border: '#484555',                  // outline-variant (1px)
  outline: '#938ea1',                 // outline (texte tertiaire, axes)
  
  // Textes
  text: '#e5e2e1',                    // on-surface (18,5:1 AAA)
  textMuted: '#c9c4d8',               // on-surface-variant (11,2:1 AAA)
  textFaint: '#938ea1',               // outline (5,1:1 AA, décoratif uniquement)
  
  // Primaire (violet)
  primary: '#cabeff',                 // primary (liens, 12,9:1 AAA)
  primaryContainer: '#7657f6',        // primary-container (arrière-plan, boutons)
  onPrimary: '#31009a',               // on-primary (texte sur primaryContainer si bg clair)
  onPrimaryContainer: '#fffaff',      // on-primary-container (texte sur primaryContainer, 20,3:1 AAA)
  primaryText: '#cabeff',             // alias de primary pour rétrocompatibilité
  
  // États fonctionnels
  success: '#41deb0',                 // secondary (12,6:1 AAA)
  successContainer: '#00c295',        // secondary-container
  pending: '#ffb95f',                 // tertiary (11,7:1 AAA)
  pendingContainer: '#a36700',        // tertiary-container
  failure: '#ffb4ab',                 // error (12,1:1 AAA)
  failureContainer: '#93000a',        // error-container
  
  // Couleurs de marque des opérateurs (logos), hors palette de l'interface.
  brand: { mtn: '#FFCC00', orange: '#FF7900' },
} as const;

/** "#RRGGBB" + opacité 0..1 => "#RRGGBBAA" */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(Math.max(alpha, 0), 1) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}

export type StatusTone = 'success' | 'pending' | 'failure' | 'neutral' | 'primary';

export function toneColors(tone: StatusTone): { fg: string; bg: string; border: string } {
  const base =
    tone === 'success'
      ? colors.success
      : tone === 'pending'
        ? colors.pending
        : tone === 'failure'
          ? colors.failure
          : tone === 'primary'
            ? colors.primary
            : colors.textMuted;
  const raw =
    tone === 'success'
      ? colors.successContainer
      : tone === 'pending'
        ? colors.pendingContainer
        : tone === 'failure'
          ? colors.failureContainer
          : tone === 'primary'
            ? colors.primaryContainer
            : colors.outline;
  // Pastille : fond 12 %, bordure 30 %.
  return { fg: base, bg: withAlpha(raw, 0.12), border: withAlpha(base, 0.3) };
}

export const radius = { 
  pill: 9999, 
  xl: 48,      // 3rem (modales, grandes cartes)
  lg: 32,      // 2rem (cartes standards)
  DEFAULT: 16, // 1rem
  md: 24,      // 1.5rem 
  sm: 8,       // 0.5rem (petits éléments)
  // Alias rétrocompatibles
  card: 32,    // alias de lg (2rem)
  modal: 48,   // alias de xl (3rem)
  field: 16,   // alias de DEFAULT (1rem, ou pill pour inputs simples)
  bar: 8,      // alias de sm (0.5rem)
} as const;

// Export brand séparément pour rétrocompatibilité
export const brand = colors.brand;

export const spacing = { 
  xs: 4,       // 0.25rem (space-xs)
  sm: 8,       // 0.5rem (space-sm)
  md: 16,      // 1rem (space-md)
  lg: 24,      // 1.5rem (space-lg, gutter)
  xl: 40,      // 2.5rem (space-xl)
  gutter: 24,  // 1.5rem (desktop)
  gutterMobile: 16, // 1rem (mobile)
  margin: 32,  // 2rem (desktop)
  marginMobile: 16, // 1rem (mobile)
} as const;

export const minTouch = 44;

export const elevation = {
  level0: colors.bg,          // #131313
  level1: colors.well,        // #1c1b1b
  level2: colors.card,        // #201f1f
  level3: colors.cardHighest, // #353534
} as const;

export const shadows = {
  violetHalo: {
    shadowColor: colors.primaryContainer,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 12 },
  },
  cardHover: {
    shadowColor: colors.primaryContainer,
    shadowOpacity: 0.12,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 12 },
  },
} as const;

export const motion = {
  pressScale: 0.95,          // Boutons, pills
  cardPressScale: 0.985,     // Cartes
  pressDuration: 150,
  enterDuration: 220,
  exitDuration: 160,
  easingOut: [0.23, 1, 0.32, 1] as const,
} as const;

export const fonts = {
  title: 'Manrope_700Bold',
  titleExtra: 'Manrope_800ExtraBold',
  ui: 'Inter_400Regular',
  uiMedium: 'Inter_500Medium',
  uiSemi: 'Inter_600SemiBold',
} as const;

// Chiffres tabulaires pour les montants (tnum, cv05, zero).
export const figureStyle = {
  fontFamily: fonts.uiSemi,
  fontVariant: ['tabular-nums'] as ('tabular-nums')[],
} as const;

export const focusRing = {
  borderWidth: 2,
  borderColor: colors.primaryContainer,
  shadowColor: colors.primaryContainer,
  shadowOpacity: 0.25,
  shadowRadius: 2,
  shadowOffset: { width: 0, height: 0 },
};

// Échelle typographique complète (Obsidian Kinetic)
export const typography = {
  // Display (grands titres marketing)
  displayLg: { 
    fontFamily: fonts.titleExtra, 
    fontSize: 48, 
    lineHeight: 56, 
    letterSpacing: -0.03 * 48,
    color: colors.text 
  },
  displayLgMobile: { 
    fontFamily: fonts.titleExtra, 
    fontSize: 36, 
    lineHeight: 44, 
    letterSpacing: -0.02 * 36,
    color: colors.text 
  },
  
  // Headlines (titres de sections)
  headlineLg: { 
    fontFamily: fonts.title, 
    fontSize: 32, 
    lineHeight: 40, 
    letterSpacing: -0.02 * 32,
    color: colors.text 
  },
  headlineLgMobile: { 
    fontFamily: fonts.title, 
    fontSize: 26, 
    lineHeight: 34, 
    letterSpacing: -0.01 * 26,
    color: colors.text 
  },
  headlineMd: { 
    fontFamily: fonts.title, 
    fontSize: 22, 
    lineHeight: 28, 
    letterSpacing: -0.01 * 22,
    color: colors.text 
  },
  headlineSm: { 
    fontFamily: fonts.title, 
    fontSize: 18, 
    lineHeight: 24, 
    letterSpacing: 0,
    color: colors.text 
  },
  
  // Body (textes courants)
  bodyLg: { 
    fontFamily: fonts.ui, 
    fontSize: 16, 
    lineHeight: 24, 
    letterSpacing: 0,
    color: colors.text 
  },
  bodyMd: { 
    fontFamily: fonts.ui, 
    fontSize: 14, 
    lineHeight: 20, 
    letterSpacing: 0,
    color: colors.textMuted 
  },
  bodySm: { 
    fontFamily: fonts.ui, 
    fontSize: 12, 
    lineHeight: 16, 
    letterSpacing: 0.01 * 12,
    color: colors.textMuted 
  },
  
  // Labels (étiquettes, boutons)
  labelLg: { 
    fontFamily: fonts.uiSemi, 
    fontSize: 14, 
    lineHeight: 20, 
    letterSpacing: 0.01 * 14,
    color: colors.text 
  },
  labelMd: { 
    fontFamily: fonts.uiMedium, 
    fontSize: 12, 
    lineHeight: 16, 
    letterSpacing: 0.02 * 12,
    color: colors.textMuted 
  },
  labelSm: { 
    fontFamily: fonts.uiSemi, 
    fontSize: 10, 
    lineHeight: 14, 
    letterSpacing: 0.04 * 10,
    color: colors.textMuted 
  },
  
  // Metric numbers (chiffres financiers)
  metricNumLg: { 
    ...figureStyle, 
    fontFamily: fonts.uiSemi, 
    fontSize: 36, 
    lineHeight: 44, 
    letterSpacing: -0.03 * 36,
    color: colors.text 
  },
  metricNumMd: { 
    ...figureStyle, 
    fontFamily: fonts.uiSemi, 
    fontSize: 24, 
    lineHeight: 32, 
    letterSpacing: -0.02 * 24,
    color: colors.text 
  },
  metricNumSm: { 
    ...figureStyle, 
    fontFamily: fonts.uiMedium, 
    fontSize: 16, 
    lineHeight: 22, 
    letterSpacing: 0,
    color: colors.text 
  },
  
  // Alias rétrocompatibles (à déprécier progressivement)
  h1: { fontFamily: fonts.titleExtra, fontSize: 28, lineHeight: 34, color: colors.text },
  h2: { fontFamily: fonts.title, fontSize: 22, lineHeight: 28, color: colors.text },
  h3: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22, color: colors.text },
  body: { fontFamily: fonts.ui, fontSize: 15, lineHeight: 22, color: colors.text },
  muted: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  label: { fontFamily: fonts.uiMedium, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  titleLg: { fontFamily: fonts.title, fontSize: 18, lineHeight: 24, color: colors.text }, // alias de headlineSm
  titleMd: { fontFamily: fonts.uiSemi, fontSize: 15, lineHeight: 21, color: colors.text },
  displayMd: { fontFamily: fonts.titleExtra, fontSize: 28, lineHeight: 34, color: colors.text }, // alias mobile
} as const;
