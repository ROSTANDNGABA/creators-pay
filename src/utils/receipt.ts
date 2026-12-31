import { formatXaf } from '../lib/format';
import { formatDateTimeFr } from '../lib/dates';

export type ReceiptLike = {
  amount_xaf: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  provider_reference: string | null;
  subscriptions: { offers: { name: string; creators: { username: string } | null } | null } | null;
};

export function buildReceiptText(p: ReceiptLike): string {
  const offer = p.subscriptions?.offers;
  return [
    'Reçu Creators Pay',
    `Montant : ${formatXaf(p.amount_xaf)}`,
    `Offre : ${offer?.name ?? '—'}${offer?.creators?.username ? ` (@${offer.creators.username})` : ''}`,
    `Date : ${formatDateTimeFr(p.paid_at ?? p.created_at)}`,
    `Statut : ${p.status === 'succeeded' ? 'payé' : p.status}`,
    `Référence : ${p.provider_reference ?? '—'}`,
  ].join('\n');
}
