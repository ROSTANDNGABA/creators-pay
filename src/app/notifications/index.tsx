/**
 * notifications — Notifications de l'utilisateur (reprise de l'original).
 * Non-lues : cadre violet + badge « Nouveau » ; tap → markNotificationRead
 * (via useMarkNotificationRead). Amélioration vs original : l'échec du
 * marquage n'est plus silencieux (toast danger).
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  AppHeader,
  Badge,
  Card,
  CardPressable,
  EmptyState,
  Screen,
  Skeleton,
  useToast,
} from '@/components/ui';
import { useMarkNotificationRead, useNotifications } from '@/features/useNotifications';
import { formatDateTimeFr } from '@/lib/dates';
import type { AppNotification } from '@/types/database';
import { palette, type } from '@/theme';

export default function Notifications() {
  const router = useRouter();
  const toast = useToast();
  const { data, isLoading, isError, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();

  function renderNotification(n: AppNotification) {
    const body = (
      <View style={styles.notifBody}>
        <View style={styles.notifHeader}>
          <Text style={styles.notifTitle} numberOfLines={1}>
            {n.title}
          </Text>
          {!n.is_read ? <Badge label="Nouveau" tone="primary" uppercase={false} /> : null}
        </View>
        <Text style={styles.notifMessage} numberOfLines={3}>
          {n.message}
        </Text>
        <Text style={styles.notifDate}>{formatDateTimeFr(n.created_at)}</Text>
      </View>
    );

    if (n.is_read) {
      return (
        <Card key={n.id} padding={14}>
          {body}
        </Card>
      );
    }

    // Non-lue : cadre violet + tap → marquage lu.
    return (
      <CardPressable
        key={n.id}
        padding={14}
        style={styles.unreadCard}
        onPress={() =>
          markRead.mutate(n.id, {
            onError: () => toast.show('Impossible de marquer comme lu.', 'danger'),
          })
        }
      >
        {body}
      </CardPressable>
    );
  }

  return (
    <Screen scroll contentStyle={styles.content}>
      <AppHeader title="Notifications" showBack onBack={() => router.back()} />

      {isLoading ? (
        <View style={styles.list}>
          <Skeleton height={80} />
          <Skeleton height={80} />
          <Skeleton height={80} />
        </View>
      ) : isError ? (
        <EmptyState
          icon="refresh"
          title="Notifications indisponibles"
          message="Vérifiez votre connexion puis réessayez."
          action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void refetch() }}
        />
      ) : (data?.length ?? 0) === 0 ? (
        <EmptyState icon="notifications" title="Aucune notification" message="Vos alertes apparaîtront ici." />
      ) : (
        <View style={styles.list}>{data?.map((n) => renderNotification(n))}</View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  list: { gap: 12 },
  unreadCard: {
    borderWidth: 1,
    borderColor: palette.primary,
  },
  notifBody: { gap: 4 },
  notifHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  notifTitle: { ...type.labelLg, color: palette.textPrimary, flex: 1 },
  notifMessage: { ...type.bodyMd, color: palette.textTertiary },
  notifDate: { ...type.bodySm, color: palette.textTertiary },
});
