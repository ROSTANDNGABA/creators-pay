import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase';

/**
 * Détermine si un utilisateur est « VIP » (badge Membre VIP).
 * Critère : ≥3 abonnements actifs (status = 'active').
 */
export function useIsVip(userId: string | undefined): boolean {
  const { data } = useQuery({
    queryKey: ['vip-status', userId],
    queryFn: async () => {
      if (!userId) return { isVip: false };

      const { data, error } = await supabase
        .from('subscriptions')
        .select('id', { count: 'exact', head: false })
        .eq('user_id', userId)
        .eq('status', 'active');

      if (error) throw error;

      return { isVip: (data?.length ?? 0) >= 3 };
    },
    enabled: !!userId,
    staleTime: 60_000, // cache 1 minute
  });

  return data?.isVip ?? false;
}
