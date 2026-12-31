import { isValidCmPhone } from './phone';

export const MIN_WITHDRAWAL_XAF = 1000;

/** Contrôle de saisie côté client (confort). La règle qui fait foi est dans request_creator_withdrawal (SQL). */
export function validateWithdrawal(i: { amount: string; operator: string | null; phone: string; available: number }): string | null {
  if (!i.operator) return 'Choisissez MTN MoMo ou Orange Money.';
  if (!isValidCmPhone(i.phone)) return 'Numéro de réception invalide.';
  const n = Number(i.amount);
  if (!Number.isInteger(n) || n <= 0) return 'Saisissez un montant valide.';
  if (n < MIN_WITHDRAWAL_XAF) return 'Le montant minimum de retrait est de 1 000 XAF.';
  if (n > i.available) return 'Solde disponible insuffisant.';
  return null;
}

export function withdrawalLabel(status: string): string {
  return ({ pending: 'En attente', approved: 'Approuvé', processing: 'En cours', paid: 'Versé', rejected: 'Refusé' } as Record<string, string>)[status] ?? status;
}

/**
 * Ton Badge du NOUVEAU kit UI (Chantier 0).
 * Migration : l'ancien 'failure' → 'danger' ; 'pending' → 'warning' (ambre).
 */
export type WithdrawalTone = 'success' | 'warning' | 'danger';

export function withdrawalTone(status: string): WithdrawalTone {
  return status === 'paid' ? 'success' : status === 'rejected' ? 'danger' : 'warning';
}
