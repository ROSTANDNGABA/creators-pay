/**
 * formatXaf — LE formateur monétaire unique du projet.
 * Remplace les deux implémentations concurrentes (format.ts::formatXaf « XAF »
 * et currency.ts::formatCurrency « FCFA »). Les maquettes affichent « FCFA ».
 *
 * formatXaf(2500) → "2 500 FCFA"
 * formatXaf(1840000, { compact: true }) → "1,8M FCFA"
 * formatXaf(2500, { suffix: 'XAF', withSuffix: false }) → "2 500"
 */
export interface FormatXafOptions {
  suffix?: 'FCFA' | 'XAF';
  compact?: boolean;
  withSuffix?: boolean;
}

const NBSP = '\u202F'; // espace fine insécable (séparation milliers fr-FR)

export function formatXaf(amount: number, options: FormatXafOptions = {}): string {
  const { suffix = 'FCFA', compact = false, withSuffix = true } = options;
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);

  let body: string;
  if (compact && abs >= 1_000_000) {
    body = `${trimZero((abs / 1_000_000).toFixed(1).replace('.', ','))}M`;
  } else if (compact && abs >= 1_000) {
    body = `${trimZero((abs / 1_000).toFixed(1).replace('.', ','))}K`;
  } else {
    body = new Intl.NumberFormat('fr-FR').format(abs).replace(/[\u202F\u00A0 ]/g, NBSP);
  }
  return `${sign}${body}${withSuffix ? `${NBSP}${suffix}` : ''}`;
}

function trimZero(s: string): string {
  return s.endsWith(',0') ? s.slice(0, -2) : s;
}

/** Compact pour compteurs d'audience : 18400 → "18,4K" */
export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace('.', ',').replace(',0', '')}K`;
  return String(n);
}

/** Durées maquettes : "45:20", "1h12m" */
export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h${String(m).padStart(2, '0')}m`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
