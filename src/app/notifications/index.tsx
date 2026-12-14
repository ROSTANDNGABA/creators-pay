import { useQuery, useQueryClient } from '@tanstack/react-query';
import React from 'react';
import { Pressable, Text } from 'react-native';
import { Card, EmptyState, Screen, Skeleton } from '@/components/ui';
import { getMyNotifications, markNotificationRead } from '@/services/notificationService';
import { colors, typography } from '@/theme';
import { formatDateTimeFr } from '@/utils/format';

export default function NotificationsScreen() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['notifications'], queryFn: getMyNotifications });
  return (
    <Screen>
      {isLoading ? <Skeleton height={70} radius={24} /> : null}
      {data?.length === 0 ? <EmptyState title="Aucune notification" /> : null}
      {data?.map((n) => (
        <Pressable key={n.id} accessibilityRole="button" accessibilityLabel={n.title} style={{ minHeight: 44 }}
          onPress={async () => { await markNotificationRead(n.id); void qc.invalidateQueries({ queryKey: ['notifications'] }); }}>
          <Card style={{ gap: 4, borderColor: n.is_read ? colors.border : colors.primary }}>
            <Text style={typography.h3}>{n.title}</Text>
            <Text style={typography.muted}>{n.message}</Text>
            <Text style={typography.label}>{formatDateTimeFr(n.created_at)}</Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
