import { useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { PAYMENT_TIMEOUT_MS, POLL_INTERVAL_MS, isFinal, resolvePaymentState, type PaymentState } from '@/utils/payment';

/**
 * Suit l'évolution d'un paiement : Realtime (ligne payments) + repli par sondage toutes les 3 s,
 * délai maximal 120 s. Le succès n'est affiché que si la base confirme `succeeded`.
 */
export function usePaymentStatus(paymentId: string | null): PaymentState {
  const [result, setResult] = useState<{ id: string; state: PaymentState } | null>(null);

  useEffect(() => {
    if (!paymentId) return;
    const startedAt = Date.now();
    let stopped = false;

    const apply = (dbStatus: string | null) => {
      if (stopped) return;
      const next = resolvePaymentState(dbStatus, Date.now() - startedAt);
      setResult({ id: paymentId, state: next });
      if (isFinal(next)) stop();
    };
    const poll = async () => {
      const { data } = await supabase.from('payments').select('status').eq('id', paymentId).maybeSingle();
      apply((data as { status?: string } | null)?.status ?? null);
    };

    const channel = supabase
      .channel(`payment-${paymentId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'payments', filter: `id=eq.${paymentId}` },
        (payload) => apply((payload.new as { status?: string }).status ?? null))
      .subscribe();
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    const timeout = setTimeout(poll, PAYMENT_TIMEOUT_MS + 50);
    void poll();

    function stop() {
      stopped = true;
      clearInterval(interval);
      clearTimeout(timeout);
      void supabase.removeChannel(channel);
    }
    return stop;
  }, [paymentId]);

  return result && result.id === paymentId ? result.state : 'pending';
}
