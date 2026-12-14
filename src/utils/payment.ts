export type PaymentState = 'pending' | 'succeeded' | 'failed' | 'cancelled' | 'expired';

export const POLL_INTERVAL_MS = 3000;
export const PAYMENT_TIMEOUT_MS = 120_000;

export function paymentStateLabel(s: PaymentState): string {
  switch (s) {
    case 'pending':
      return 'En attente de confirmation';
    case 'succeeded':
      return 'Paiement confirmé';
    case 'failed':
      return 'Paiement échoué';
    case 'cancelled':
      return 'Paiement annulé';
    case 'expired':
      return 'Délai dépassé';
  }
}

export function isFinal(s: PaymentState): boolean {
  return s !== 'pending';
}

/** Statut brut de la base (+ durée écoulée) => état affiché. Le client ne décide jamais du succès. */
export function resolvePaymentState(dbStatus: string | null | undefined, elapsedMs: number): PaymentState {
  if (dbStatus === 'succeeded' || dbStatus === 'failed' || dbStatus === 'cancelled') return dbStatus;
  return elapsedMs >= PAYMENT_TIMEOUT_MS ? 'expired' : 'pending';
}
