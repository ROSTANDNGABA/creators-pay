/**
 * features/useNotifications — notifications de l'utilisateur (RLS côté serveur)
 * + marquage lu avec gestion d'erreur (l'ancien code l'ignorait).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getMyNotifications, markNotificationRead } from '@/services/notificationService';

export function useNotifications() {
  return useQuery({ queryKey: ['notifications'], queryFn: () => getMyNotifications() });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
