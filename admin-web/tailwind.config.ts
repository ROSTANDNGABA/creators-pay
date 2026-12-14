import type { Config } from 'tailwindcss';

// Jetons « Obsidian Kinetic » synchronisés avec src/theme/tokens.ts (source : DESIGN.md YAML).
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        bg: '#131313',
        well: '#1c1b1b',
        card: '#201f1f',
        cardHigh: '#2a2a2a',
        cardHighest: '#353534',
        // Bordures
        border: '#484555',
        outline: '#938ea1',
        // Textes
        ink: '#e5e2e1',
        muted: '#c9c4d8',
        faint: '#938ea1',
        // Primaire (violet)
        primary: '#cabeff',
        primaryContainer: '#7657f6',
        onPrimary: '#31009a',
        onPrimaryContainer: '#fffaff',
        // États
        success: '#41deb0',
        successContainer: '#00c295',
        pending: '#ffb95f',
        pendingContainer: '#a36700',
        failure: '#ffb4ab',
        failureContainer: '#93000a',
        // Alias rétrocompat
        primaryText: '#cabeff',
        elevated: '#353534',
        line: '#484555',
      },
      borderRadius: {
        pill: '9999px',
        xl: '3rem',    // 48px
        lg: '2rem',    // 32px
        DEFAULT: '1rem', // 16px
        md: '1.5rem',  // 24px
        sm: '0.5rem',  // 8px
        // Alias rétrocompat
        card: '2rem',
        modal: '3rem',
        field: '1rem',
        bar: '0.5rem',
      },
      spacing: {
        'space-xs': '0.25rem',
        'space-sm': '0.5rem',
        'space-md': '1rem',
        'space-lg': '1.5rem',
        'space-xl': '2.5rem',
        'gutter': '1.5rem',
        'gutter-mobile': '1rem',
        'margin': '2rem',
        'margin-mobile': '1rem',
      },
      fontFamily: {
        title: ['var(--font-manrope)', 'sans-serif'],
        sans: ['var(--font-inter)', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['48px', { lineHeight: '56px', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-lg-mobile': ['36px', { lineHeight: '44px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'headline-lg': ['32px', { lineHeight: '40px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'headline-lg-mobile': ['26px', { lineHeight: '34px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'headline-md': ['22px', { lineHeight: '28px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'headline-sm': ['18px', { lineHeight: '24px', letterSpacing: '0em', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0em', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0em', fontWeight: '400' }],
        'body-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.01em', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.01em', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '500' }],
        'label-sm': ['10px', { lineHeight: '14px', letterSpacing: '0.04em', fontWeight: '600' }],
        'metric-num-lg': ['36px', { lineHeight: '44px', letterSpacing: '-0.03em', fontWeight: '600' }],
        'metric-num-md': ['24px', { lineHeight: '32px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'metric-num-sm': ['16px', { lineHeight: '22px', letterSpacing: '0em', fontWeight: '500' }],
      },
      boxShadow: {
        halo: '0 12px 32px -8px rgba(118,87,246,0.12)',
        haloStrong: '0 24px 48px -12px rgba(0,0,0,0.85)',
      },
      maxWidth: { page: '1440px' },
    },
  },
  plugins: [],
} satisfies Config;
