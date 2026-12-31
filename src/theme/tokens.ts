import { TextStyle, ViewStyle } from 'react-native';

/** Palette claire Creators Pay, partagée par les écrans, formulaires et composants. */

export const palette = {
  // ── Surfaces ─────────────────────────────────────────────────────────────
  surface: '#F7F9F8',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#FFFFFF',
  surfaceContainer: '#FFFFFF',
  surfaceContainerHigh: '#F1F5F2',
  surfaceContainerHighest: '#E7EEE9',
  surfaceBright: '#FFFFFF',

  // ── Texte ────────────────────────────────────────────────────────────────
  textPrimary: '#111111',
  textSecondary: '#333333',
  textTertiary: '#666666',
  textFaint: '#858585',

  // ── Actions noires sur surfaces blanches ; vert conservé dans le logo ────
  primary: '#111111',
  primaryContainer: '#111111',
  onPrimaryContainer: '#FFFFFF',
  primaryGlow: 'rgba(17, 17, 17, 0.10)',
  logoInk: '#111C2A',
  logoGreen: '#078F69',
  logoGreenBright: '#12B886',
  logoPaper: '#F8FFFC',

  // ── Statuts financiers ──────────────────────────────────────────────────
  success: '#167D52',
  successContainer: '#DDF2E5',
  onSuccessContainer: '#185B36',
  warning: '#94620D',
  warningContainer: '#FFF1D3',
  onWarningContainer: '#704A08',
  danger: '#B43434',
  dangerContainer: '#FBE8E6',
  onDangerContainer: '#8C2929',

  // ── Traces / séparations ────────────────────────────────────────────────
  hairline: 'rgba(23, 35, 28, 0.10)',
  chartTrack: '#E2EAE5',
  barTrack: '#EEF2EF',
  scrim: 'rgba(14, 22, 17, 0.48)',

  // ── Marques opérateurs & YouTube (isolées hors palette UI) ──────────────
  wave: '#1DA1F2',
  orange: '#FF7900',
  mtn: '#FFCC00',
  moov: '#005CA9',
  youtube: '#FF0000',
  // Surfaces d'authentification, d'accueil et des pages de navigation.
  lightWhite: '#FFFFFF',
  lightBlack: '#111111',
  lightTitle: '#111111',
  lightTextSecondary: '#333333',
  lightMuted: '#707070',
  lightMutedStrong: '#555555',
  lightMutedSubtle: '#858585',
  lightField: '#F4F6F5',
  lightTile: '#EFF3F0',
  lightSuccess: '#167D52',
  lightDanger: '#B43434',
  lightWarning: '#94620D',
  lightSuccessSurface: '#E1F3E7',
  lightDangerSurface: '#FBE8E6',
  lightWarningSurface: '#FFF1D3',
  lightBorder: '#DDE5DF',
  lightIcon: '#68766E',
  lightPlaceholder: '#87938C',
  lightAction: '#111111',
  onWarningDark: '#563800',
  dangerBright: '#B42318',
  modalSurface: '#FFFFFF',
} as const;

// Aliases maintenus pour les composants historiques encore présents dans l'app.
export const colors = {
  ...palette,
  primaryText: palette.textPrimary,
  text: palette.textPrimary,
  textMuted: palette.textTertiary,
  card: palette.surfaceContainer,
  cardHighest: palette.surfaceContainerHighest,
  border: palette.hairline,
  well: palette.surfaceContainerLowest,
  onPrimary: palette.onPrimaryContainer,
} as const;
export const brand = { mtn: palette.mtn, orange: palette.orange } as const;
export const fonts = {
  title: fontFamilyAlias('manropeSemi'),
  ui: fontFamilyAlias('interRegular'),
  uiMedium: fontFamilyAlias('interMedium'),
  uiSemi: fontFamilyAlias('interSemi'),
} as const;
export type StatusTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
export const typography = {
  h2: { fontFamily: 'Manrope_600SemiBold', fontSize: 22, lineHeight: 28, color: palette.textPrimary },
  muted: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, color: palette.textTertiary },
} as const;

function fontFamilyAlias(key: 'manropeSemi' | 'interRegular' | 'interMedium' | 'interSemi') {
  return key === 'manropeSemi' ? 'Manrope_600SemiBold' : key === 'interRegular' ? 'Inter_400Regular' : key === 'interMedium' ? 'Inter_500Medium' : 'Inter_600SemiBold';
}

/** hex + alpha → 'rgba(...)' */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Palette étendue avec alphas usuels (évite les alphas « magiques » dans les écrans) */
export const alpha = {
  primary8: withAlpha(palette.primaryContainer, 0.08),
  primary12: withAlpha(palette.primaryContainer, 0.12),
  primary15: withAlpha(palette.primaryContainer, 0.15),
  primary20: withAlpha(palette.primaryContainer, 0.2),
  primary40: withAlpha(palette.primaryContainer, 0.4),
  primaryRing: withAlpha(palette.primaryContainer, 0.25), // ring de focus 2px
  success10: withAlpha(palette.success, 0.1),
  success15: withAlpha(palette.success, 0.15),
  success30: withAlpha(palette.success, 0.3),
  warning12: withAlpha(palette.warning, 0.12),
  warning30: withAlpha(palette.warning, 0.3),
  danger12: withAlpha('#EF4444', 0.12),
  danger25: withAlpha('#EF4444', 0.25),
  danger40: withAlpha('#EF4444', 0.4),
} as const;

// ── Typographie ───────────────────────────────────────────────────────────
// Polices chargées dans app/_layout.tsx (expo-google-fonts) :
//   Inter_400Regular / Inter_500Medium / Inter_600SemiBold / Inter_700Bold
//   Manrope_600SemiBold / Manrope_700Bold
export const font = {
  manropeSemi: 'Manrope_600SemiBold',
  manropeBold: 'Manrope_700Bold',
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interSemi: 'Inter_600SemiBold',
  interBold: 'Inter_700Bold',
} as const;

export type TypePreset = {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
};

export const type = {
  // Manrope — display & headlines
  displayMobile: { fontFamily: font.manropeBold, fontSize: 36, lineHeight: 44, letterSpacing: -0.72 } as TypePreset, // 36/700/-0.02em
  headlineLg: { fontFamily: font.manropeSemi, fontSize: 26, lineHeight: 34, letterSpacing: -0.26 } as TypePreset, // 26/600/-0.01em
  headlineMd: { fontFamily: font.manropeSemi, fontSize: 22, lineHeight: 28, letterSpacing: -0.22 } as TypePreset,
  headlineSm: { fontFamily: font.manropeSemi, fontSize: 18, lineHeight: 24, letterSpacing: 0 } as TypePreset,
  // Inter — corps & labels
  bodyLg: { fontFamily: font.interRegular, fontSize: 16, lineHeight: 24, letterSpacing: 0 } as TypePreset,
  bodyMd: { fontFamily: font.interRegular, fontSize: 14, lineHeight: 20, letterSpacing: 0 } as TypePreset,
  bodySm: { fontFamily: font.interRegular, fontSize: 12, lineHeight: 16, letterSpacing: 0.12 } as TypePreset,
  labelLg: { fontFamily: font.interSemi, fontSize: 14, lineHeight: 20, letterSpacing: 0.14 } as TypePreset,
  labelMd: { fontFamily: font.interMedium, fontSize: 12, lineHeight: 16, letterSpacing: 0.24 } as TypePreset,
  labelSm: { fontFamily: font.interSemi, fontSize: 10, lineHeight: 14, letterSpacing: 0.4 } as TypePreset, // micro-labels UPPERCASE
  // Inter — métriques financières (tabular)
  metricLg: { fontFamily: font.interSemi, fontSize: 36, lineHeight: 44, letterSpacing: -1.08 } as TypePreset,
  metricMd: { fontFamily: font.interSemi, fontSize: 24, lineHeight: 32, letterSpacing: -0.48 } as TypePreset,
  metricSm: { fontFamily: font.interMedium, fontSize: 16, lineHeight: 22, letterSpacing: 0 } as TypePreset,
} as const;

/** Chiffres tabulaires pour tout montant / compteur (style Text à spread) */
export const figureStyle = { fontVariant: ['tabular-nums'] as ('tabular-nums')[] };

// ── Espacements (grille 8pt) ──────────────────────────────────────────────
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
  gutter: 16, // gutter-mobile 1rem
  gutterLg: 24,
  screenH: 16, // marge horizontale d'écran mobile
  bottomNav: 96, // réserve sous la bottom-nav flottante
} as const;

// ── Rayons ─────────────────────────────────────────────────────────────────
export const radius = {
  pill: 9999,
  card: 16, // rounded-DEFAULT (1rem) — cartes & modules
  cardLg: 24, // rounded-2xl — grandes cartes / profil
  sheet: 28, // top radius du bottom-sheet
  field: 16, // inputs multilignes
  small: 12,
} as const;

// ── Cibles tactiles & motion ───────────────────────────────────────────────
export const minTouch = 44;
export const motion = {
  pressScale: 0.98,
  durationFast: 120,
  duration: 200,
} as const;

// ── Élévations (RN shadows) ───────────────────────────────────────────────
export const shadow = {
  none: {} as ViewStyle,
  card: {
    shadowColor: '#183327',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  } as ViewStyle,
  header: {
    shadowColor: '#183327',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  } as ViewStyle,
  bottomNav: {
    shadowColor: '#183327',
    shadowOpacity: 0.10,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -2 },
    elevation: 5,
  } as ViewStyle,
  cta: {
    shadowColor: palette.primaryContainer,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  } as ViewStyle,
  overlay: {
    shadowColor: '#111A14',
    shadowOpacity: 0.24,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  } as ViewStyle,
} as const;

/** Preset typo + couleur → TextStyle */
export function textStyle(preset: TypePreset, color: string): TextStyle {
  return { ...preset, color } as TextStyle;
}
