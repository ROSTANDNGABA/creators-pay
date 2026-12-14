import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { supabase } from '@/services/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Demande l'autorisation et enregistre le jeton Expo de l'appareil (table push_tokens). Silencieux en cas d'échec. */
export function usePushRegistration(userId: string | undefined) {
  useEffect(() => {
    if (!userId || Platform.OS === 'web') return;
    (async () => {
      try {
        const perm = await Notifications.requestPermissionsAsync();
        if (!perm.granted) return;
        const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
        const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
        await supabase.from('push_tokens').upsert({ user_id: userId, token, platform: Platform.OS }, { onConflict: 'token', ignoreDuplicates: true });
      } catch {
        /* simulateur, permission refusée ou projet EAS absent : les notifications restent disponibles dans l'application */
      }
    })();
  }, [userId]);
}
