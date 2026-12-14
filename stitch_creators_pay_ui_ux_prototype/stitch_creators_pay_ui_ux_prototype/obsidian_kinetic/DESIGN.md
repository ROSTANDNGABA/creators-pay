---
name: Obsidian Kinetic
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#c9c4d8'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#938ea1'
  outline-variant: '#484555'
  surface-tint: '#cabeff'
  primary: '#cabeff'
  on-primary: '#31009a'
  primary-container: '#7657f6'
  on-primary-container: '#fffaff'
  inverse-primary: '#603edf'
  secondary: '#41deb0'
  on-secondary: '#003829'
  secondary-container: '#00c295'
  on-secondary-container: '#004936'
  tertiary: '#ffb95f'
  on-tertiary: '#472a00'
  tertiary-container: '#a36700'
  on-tertiary-container: '#fffaf9'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e6deff'
  primary-fixed-dim: '#cabeff'
  on-primary-fixed: '#1c0062'
  on-primary-fixed-variant: '#481ac7'
  secondary-fixed: '#65fbcb'
  secondary-fixed-dim: '#41deb0'
  on-secondary-fixed: '#002117'
  on-secondary-fixed-variant: '#00513d'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  display-lg:
    fontFamily: Manrope
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.03em
  display-lg-mobile:
    fontFamily: Manrope
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Manrope
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Manrope
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Manrope
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: 0em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
  metric-num-lg:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '600'
    lineHeight: 44px
    letterSpacing: -0.03em
  metric-num-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  metric-num-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '500'
    lineHeight: 22px
    letterSpacing: 0em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system establishes a high-performance, dark-mode financial ecosystem tailored for digital entrepreneurs, media syndicates, and solo content creators. It fuses technical precision with executive luxury. The visual tone eschews playful, consumer-grade fintech tropes in favor of an elite, hyper-focused cockpit aesthetic—communicating liquidity, absolute security, and institutional prestige.

Drawing inspiration from **Technical Modernism** and **Tactile Glassmorphism**, the interface layers deeply saturated, light-absorbing obsidian foundations with laser-crisp geometric dividers, luminescent data surfaces, and intense ultraviolet interactive anchors. The atmosphere inspires focused confidence: every transaction, subscription metric, and payout event feels immediate, weighty, and definitive.

## Colors

The system uses a strictly controlled chromatic hierarchy to maintain executive legibility across dense analytic surfaces:

- **Foundation Layers:** The primary base canvas is anchored at `#080808` (Deep Obsidian). Structural wells and navigation shells reside at `#111111`, while elevated panels, cards, and data tiles live at `#1B1B1B`.
- **Boundaries & Dividers:** Subtle perimeter containment uses `#303030` at 1px thickness. It defines visual zones without distracting from critical metrics.
- **Typographic Values:** High-emphasis data points, balances, and headers demand `#FFFFFF`. Secondary explanations, metric labels, and timestamps utilize `#A5A5A5`. Dimmed tertiary meta-values use `#666666`.
- **Identity & Primary Action:** `#7657F6` (Electric Violet) acts as the primary interactive beacon for calls to action, active navigation states, selected nodes, and system focus rings.
- **Financial Status Indicators:** 
  - Revenue increases, completed withdrawals, and active states: `#16C79A` (Emerald Mint).
  - Escrow holds, processing cycles, and pending subscription actions: `#F59E0B` (Amber).
  - Failed transactions, churn events, and security revocations: `#EF4444` (Coral Crimson).

## Typography

The typography pairs **Manrope** for authoritative structural displays and section anchors with **Inter** for operational UI and tabular financial data. 

All financial metrics, currency tickers, ledger tables, and analytical counts must mandate OpenType font features `font-feature-settings: "tnum" 1, "cv05" 1, "zero" 1` to ensure tabular alignment and slashed zeros, preventing layout jitter during real-time balance streaming. Uppercase micro-labels (`label-sm`) require tracking to preserve legibility against deep dark surfaces.

## Layout & Spacing

The system runs on an 8pt modular grid architecture. The responsive layout shifts across three distinct viewports:

- **Desktop (>= 1280px):** 12-column fluid grid within a 1440px maximum canvas boundary. Margins sit at `2.5rem`, with gutters at `1.5rem`. Primary layout employs a persistent fixed left-hand command dock (280px) and a main analytic cockpit.
- **Tablet (768px - 1279px):** 8-column layout. Gutters compress to `1.25rem` and outer margins adjust to `1.5rem`. The command dock collapses into an icon rail (72px).
- **Mobile (< 768px):** 4-column layout. Gutters and canvas margins lock to `1rem`. Structural analytics stack into a single column, anchored by a bottom floating operational navigation bar.

All component internal paddings strictly follow the `space-*` tokens. Metric cards prioritize a generous horizontal padding (`space-lg`) paired with balanced vertical clearance (`space-md`) to ensure breathing room between monetary values and auxiliary micro-charts.

## Elevation & Depth

Visual hierarchy is maintained through precise surface brightness steps and monochromatic edge definition rather than traditional heavy drop shadows:

- **Level 0 (Floor):** Canvas background (`#080808`), flat, absorbs light.
- **Level 1 (Panels & Wells):** Recessed containers and persistent sidebars (`#111111`) framed with a crisp border (`1px solid #303030`).
- **Level 2 (Cards & Active Modules):** Elevated interactive cards (`#1B1B1B`), framed with `1px solid #303030`. On hover, border color transitions to `#7657F6` at 40% opacity, paired with an ambient tinted glow: `box-shadow: 0 12px 32px -8px rgba(118, 87, 246, 0.12)`.
- **Level 3 (Modals, Overlays & Popovers):** Highest tier surfaces (`#202020`) with full frosted glass backing (`backdrop-filter: blur(16px); background: rgba(27, 27, 27, 0.85)`), held by a high-contrast boundary (`1px solid rgba(255, 255, 255, 0.12)`) and deep environmental occlusion (`box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.85)`).

## Shapes

The design uses a high-contrast hybrid geometry. The foundational shape token is **Pill-shaped (Level 3)**, establishing smooth ergonomics for interactive touchpoints while utilizing structured rectangular surfaces for data density:

- **Buttons, Badges, Filter Chips, Mobile Money Selectors:** Fully rounded pill radius (`9999px` / `rounded-full`). This softens the analytical rigidity of financial charts and signals immediate touch affordance.
- **Data Cards, Chart Panels, Modal Windows:** Framed with generous rounding (`rounded-xl` at 1.5rem to 2rem) to hold high-density tabular and graphical information cleanly.
- **Micro-elements (Checkboxes, Input Wells, Progress Bars):** Set to `rounded-lg` (0.75rem to 1rem) or fully rounded pill tracks for progress meters.

## Components

### Buttons & Interactive Controls
- **Primary Action:** Solid Electric Violet (`#7657F6`) background, text in `#FFFFFF`, fully rounded pill (`border-radius: 9999px`). Hover state delivers a subtle luminance rise with violet perimeter bloom.
- **Secondary Action:** Dark slate container (`#1B1B1B`), border `1px solid #303030`, text in `#FFFFFF`. Hover elevates the border to `#7657F6`.
- **Destructive Action:** Low-alpha crimson tint (`rgba(239, 68, 68, 0.12)`), text in `#EF4444`, border `1px solid rgba(239, 68, 68, 0.25)`.

### Status Badges & Chips
- Fully rounded pills (`padding: 4px 12px`).
- **Active / Paid:** Background `rgba(22, 199, 154, 0.12)`, text `#16C79A`, border `1px solid rgba(22, 199, 154, 0.3)`. Accompanied by a 6px solid emerald dot.
- **Pending / In Escrow:** Background `rgba(245, 158, 11, 0.12)`, text `#F59E0B`, border `1px solid rgba(245, 158, 11, 0.3)`.
- **Expired / Cancelled:** Background `rgba(239, 68, 68, 0.12)`, text `#EF4444`, border `1px solid rgba(239, 68, 68, 0.3)`.

### Financial Cards & Creator Stats
- Cards sit on `#1B1B1B` with a `1px solid #303030` stroke and `1.5rem` corner radius.
- **Header:** Creator avatar (circular, bordered with 2px `#7657F6`), creator handle in `#FFFFFF`, subscriber badge adjacent.
- **Metrics Core:** Massive tabular numerical displays (`metric-num-lg`) showing earnings, paired with green/red micro trend tags indicating percentage delta.

### Financial Visualizations
- **Circular Progress Gauges:** Track background in `#242424` with an active sweep rendered in `#7657F6` or `#16C79A`. Stroke caps are fully rounded.
- **Histograms & Bar Metrics:** Column tracks colored in `#1F1F1F`. Active balance bars use a dual-stop vertical gradient from `#7657F6` (top) to `rgba(118, 87, 246, 0.2)` (bottom), rounded at the top edge.
- **Linear Progress Bars:** Height 8px, track `#242424`, filled indicator `#16C79A` with complete pill rounding.

### Mobile Money & Payment Method Selectors
- Modular pill-bracket cards. Inactive state: `#111111` base, `1px solid #303030`. Active state: border shifts to 2px solid `#7657F6` with subtle inner surface glow (`rgba(118, 87, 246, 0.08)`).
- Left slot hosts network operator glyph or bank identifier; center contains account phone number or IBAN in tabular monospace; right contains custom radio indicator.

### Input Fields
- Surface: `#111111`, border `1px solid #303030`, corner radius `9999px` (or `12px` for multiline forms).
- Typographic input: `#FFFFFF`, placeholder text in `#666666`.
- Leading and trailing slots contain functional icons (e.g., search, currency symbols) set to `#A5A5A5`.
- Active focus state: border shifts immediately to `#7657F6` with a non-blurring ring `box-shadow: 0 0 0 2px rgba(118, 87, 246, 0.25)`.