import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase';

/** Invalidates mobile read models when the corresponding database rows change. */
export function useRealtimeSync(userId?: string, creatorId?: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;

    const refreshCatalog = () => {
      void queryClient.invalidateQueries({ queryKey: ['search'] });
      void queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      void queryClient.invalidateQueries({ queryKey: ['published-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['creator-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['content'] });
    };
    const refreshCreators = () => {
      void queryClient.invalidateQueries({ queryKey: ['creators'] });
      void queryClient.invalidateQueries({ queryKey: ['creator'] });
      void queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      refreshCatalog();
    };
    const refreshCategories = () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      refreshCatalog();
    };
    const refreshOffers = () => {
      void queryClient.invalidateQueries({ queryKey: ['creator-offers'] });
      void queryClient.invalidateQueries({ queryKey: ['creator-offers-all'] });
      void queryClient.invalidateQueries({ queryKey: ['offer'] });
      void queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      void queryClient.invalidateQueries({ queryKey: ['content'] });
    };
    const refreshAccountActivity = () => {
      void queryClient.invalidateQueries({ queryKey: ['subscriptions', userId] });
      void queryClient.invalidateQueries({ queryKey: ['payments', userId] });
      void queryClient.invalidateQueries({ queryKey: ['payment'] });
      void queryClient.invalidateQueries({ queryKey: ['creator-dashboard'] });
    };
    const refreshCreatorFinance = () => {
      void queryClient.invalidateQueries({ queryKey: ['creator-dashboard'] });
      if (creatorId) {
        void queryClient.invalidateQueries({ queryKey: ['transactions', creatorId] });
        void queryClient.invalidateQueries({ queryKey: ['withdrawals', creatorId] });
      }
    };

    const channel = supabase
      .channel(`app-db-sync-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contents' }, refreshCatalog)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'creators' }, refreshCreators)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, refreshCreators)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, refreshCategories)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, refreshOffers)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscriptions', filter: `user_id=eq.${userId}` }, refreshAccountActivity)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments', filter: `user_id=eq.${userId}` }, refreshAccountActivity)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'creator_wallets', ...(creatorId ? { filter: `creator_id=eq.${creatorId}` } : {}) }, refreshCreatorFinance)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', ...(creatorId ? { filter: `creator_id=eq.${creatorId}` } : {}) }, refreshCreatorFinance)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'commissions', ...(creatorId ? { filter: `creator_id=eq.${creatorId}` } : {}) }, refreshCreatorFinance)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'withdrawals', ...(creatorId ? { filter: `creator_id=eq.${creatorId}` } : {}) }, refreshCreatorFinance)
      .subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
          // A reconnect can miss events; resync active screens when the socket returns.
          refreshCatalog();
          refreshCreators();
          refreshCategories();
          refreshOffers();
          refreshAccountActivity();
          refreshCreatorFinance();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('La synchronisation Realtime Supabase est indisponible.', error);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [creatorId, queryClient, userId]);
}
