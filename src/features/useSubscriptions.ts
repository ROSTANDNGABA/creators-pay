/**
 * features/useSubscriptions — abonnements de l'utilisateur connecté.
 * queryKey ['subscriptions', uid] (identique à l'onglet Abonnements d'origine).
 */
import { useQuery } from '@tanstack/react-query';

import { getMySubscriptions } from '@/services/subscriptionService';
import type { Subscription } from '@/types/database';

export function useMySubscriptions(userId?: string) {
  return useQuery({
    queryKey: ['subscriptions', userId ?? ''],
    queryFn: () => getMySubscriptions(userId as string),
    enabled: !!userId,
  });
}

/** Répartition actives / passées (même logique que l'écran d'origine). */
export function splitSubscriptions(subs: Subscription[] | undefined): {
  active: Subscription[];
  past: Subscription[];
} {
  const active = (subs ?? []).filter((s) => s.status === 'active');
  const past = (subs ?? []).filter((s) => s.status !== 'active');
  return { active, past };
}
