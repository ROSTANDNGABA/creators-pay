/**
 * features/usePayments — historique + reçu + initiation de paiement.
 *
 * PAIEMENT — contrats inchangés (cœur de sécurité de l'app) :
 *  - Edge Function « initiate-payment » avec header Idempotency-Key
 *    (clé générée côté client, RÉGÉNÉRÉE à chaque retry) ;
 *  - le client ne confirme JAMAIS un paiement : le retour n'est que « pending »,
 *    le passage à « succeeded » vient du serveur (webhook fournisseur) ;
 *  - le suivi de statut (Realtime + polling 3 s / timeout 120 s) reste dans
 *    hooks/usePaymentStatus (copié à l'identique).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getMyPayments,
  getPaymentReceiptById,
  initiateMobileMoneyPayment,
  PaymentInitError,
  type InitiateResult,
  type PaymentReceipt,
} from '@/services/subscriptionService';

export function useMyPayments(userId?: string) {
  return useQuery({
    queryKey: ['payments', userId ?? ''],
    queryFn: () => getMyPayments(userId as string),
    enabled: !!userId,
  });
}

/** Reçu unitaire (fixe l'ancien chargement des 100 paiements + find()). */
export function usePaymentReceipt(paymentId?: string) {
  return useQuery({
    queryKey: ['payment', paymentId ?? ''],
    queryFn: () => getPaymentReceiptById(paymentId as string),
    enabled: !!paymentId,
  });
}

export interface InitiateVariables {
  offerId: string;
  phone: string;
  operator: 'mtn_momo' | 'orange_money';
  idempotencyKey?: string;
}

export function useInitiatePayment() {
  const queryClient = useQueryClient();
  return useMutation<InitiateResult, PaymentInitError, InitiateVariables>({
    mutationFn: (vars) => initiateMobileMoneyPayment(vars),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
}

/** Libellé du moyen de paiement (reçu / historique). */
export function providerLabel(provider: string): string {
  if (provider === 'mtn_momo') return 'MTN MoMo';
  if (provider === 'orange_money') return 'Orange Money';
  return provider;
}

export type { PaymentReceipt };
