import type { Config } from 'tailwindcss';

// Palette claire « Creators Pay Operations » : écrans de gestion lisibles, accents forêt.
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        bg: '#E9E7E7',
        well: '#F5F7F5',
        card: '#FFFFFF',
        cardHigh: '#EFF3F0',
        cardHighest: '#E4ECE7',
        // Bordures
        border: '#DEE5E0',
        outline: '#A1AAA4',
        // Textes
        ink: '#15231C',
        muted: '#68756D',
        faint: '#89948D',
        // Vert forêt, accordé aux paiements et à l'identité Creators Pay.
        primary: '#07543A',
        primaryContainer: '#0B6847',
        onPrimary: '#FFFFFF',
        onPrimaryContainer: '#E7F5ED',
        // États
        success: '#14804A',
        successContainer: '#DDF3E5',
        pending: '#94620D',
        pendingContainer: '#FFF2D7',
        failure: '#B43434',
        failureContainer: '#FBE8E6',
        // Alias rétrocompat
        primaryText: '#07543A',
        elevated: '#EDF2EF',
        line: '#DEE5E0',
      },
      borderRadius: {
        pill: '9999px',
        xl: '1.75rem',
        lg: '1.5rem',
        DEFAULT: '1rem',
        md: '1.25rem',
        sm: '0.5rem',  // 8px
        // Alias rétrocompat
        card: '1.25rem',
        modal: '1.75rem',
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
        halo: '0 8px 24px -8px rgba(7,84,58,0.16)',
        haloStrong: '0 24px 48px -16px rgba(21,35,28,0.2)',
        card: '0 8px 28px rgba(24,48,36,0.045)',
      },
      maxWidth: { page: '1440px' },
    },
  },
  plugins: [],
} satisfies Config;
