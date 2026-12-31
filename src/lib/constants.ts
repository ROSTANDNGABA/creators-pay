/**
 * Constantes métier CREATORS PAY — opérateurs Mobile Money (UEMOA/CEMAC),
 * catégories de contenus, périodes d'analyse.
 * Couleurs de marque isolées de la palette UI (cf. DESIGN.md).
 */
import { palette, withAlpha } from '../theme';

export type OperatorId = 'wave' | 'orange' | 'mtn' | 'moov';

export interface Operator {
  id: OperatorId;
  name: string;
  sub: string; // description / pays couverts
  icon: string; // nom Stitch
  color: string; // couleur de marque (icône)
  tint: string; // fond pastille (alpha)
  recommended?: boolean;
  feeLabel?: string;
}

export const OPERATORS: Operator[] = [
  {
    id: 'orange',
    name: 'Orange Money',
    sub: 'CI, SN, CM, ML, BF',
    icon: 'account_balance_wallet',
    color: palette.orange,
    tint: withAlpha(palette.orange, 0.15),
    recommended: true,
  },
  {
    id: 'mtn',
    name: 'MTN Mobile Money',
    sub: 'MoMo Pay instantané',
    icon: 'contactless',
    color: palette.mtn,
    tint: withAlpha(palette.mtn, 0.15),
  },
  {
    id: 'moov',
    name: 'Moov Money',
    sub: 'Flooz & Moov Africa',
    icon: 'send_to_mobile',
    color: palette.moov,
    tint: withAlpha(palette.moov, 0.15),
  },
  {
    id: 'wave',
    name: 'Wave',
    sub: 'Paiement sans frais supplémentaires',
    icon: 'waves',
    color: palette.wave,
    tint: withAlpha(palette.wave, 0.15),
    feeLabel: '0 FCFA de frais',
  },
];

export function getOperator(id: OperatorId): Operator | undefined {
  return OPERATORS.find((o) => o.id === id);
}

/** Catégories de contenus (chips explorer / publication) */
export interface CategoryDef {
  label: string;
  icon: string;
}

export const CATEGORIES: CategoryDef[] = [
  { label: 'Tous', icon: 'explore' },
  { label: 'Tech & IA', icon: 'auto_awesome' },
  { label: 'Business', icon: 'trending_up' },
  { label: 'Finance & Crypto', icon: 'currency_exchange' },
  { label: 'Design & Vidéo', icon: 'movie_edit' },
  { label: 'Développement', icon: 'terminal' },
  { label: 'Musique & Audio', icon: 'headphones' },
  { label: 'Création de contenu', icon: 'video_camera_front' },
];

/** Périodes d'analyse (dashboard créateur) */
export const PERIODS = [
  { key: '7d', label: '7J' },
  { key: '30d', label: '30J' },
  { key: '6m', label: '6M' },
  { key: '1y', label: '1A' },
] as const;

export type PeriodKey = (typeof PERIODS)[number]['key'];

/** Monétisation d'une masterclass (modèle des maquettes) */
export type MonetizationMode = 'vip' | 'ppv' | 'free';

export const MONETIZATION_LABELS: Record<MonetizationMode, string> = {
  vip: 'Inclus Abonnement VIP',
  ppv: 'Pay-per-view',
  free: 'Extrait gratuit',
};
