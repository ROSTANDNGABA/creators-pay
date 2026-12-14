import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Screen, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { getMySubscriptions } from '@/services/subscriptionService';
import { colors, figureStyle, typography } from '@/theme';
import { daysLeft, formatDateFr, formatXaf } from '@/utils/format';

export default function SubscriptionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['subscriptions', user?.id], queryFn: () => getMySubscriptions(user!.id), enabled: !!user });
  const active = data?.filter((s) => s.status === 'active') ?? [];
  const past = data?.filter((s) => s.status !== 'active') ?? [];

  return (
    <Screen>
      <Button label="Historique des paiements" variant="secondary" onPress={() => router.push('/history' as never)} />
      {isLoading ? <Skeleton height={110} radius={24} /> : null}
      {error ? <EmptyState title="Chargement impossible" actionLabel="Réessayer" onAction={() => void refetch()} /> : null}
      {data && data.length === 0 ? <EmptyState title="Aucun abonnement" message="Explorez les créateurs pour vous abonner." actionLabel="Explorer" onAction={() => router.push('/(tabs)/search')} /> : null}
      {active.length > 0 ? <Text style={typography.h3}>Actifs</Text> : null}
      {active.map((s) => (
        <Card key={s.id} onPress={() => s.offers?.creator_id && router.push(`/creator/${s.offers.creator_id}` as never)} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={typography.h3}>{s.offers?.name}</Text>
            <Badge label="Actif" tone="success" />
          </View>
          <Text style={typography.muted}>@{s.offers?.creators?.username} · expire le {formatDateFr(s.expires_at)}</Text>
          <Text style={[figureStyle, { color: colors.textMuted }]}>{daysLeft(s.expires_at)} jour(s) restant(s)</Text>
        </Card>
      ))}
      {past.length > 0 ? <Text style={typography.h3}>Terminés</Text> : null}
      {past.map((s) => (
        <Card key={s.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={typography.h3}>{s.offers?.name}</Text>
            <Badge label={s.status === 'expired' ? 'Expiré' : 'Annulé'} tone={s.status === 'expired' ? 'pending' : 'failure'} />
          </View>
          <Text style={typography.muted}>{formatXaf(s.offers?.price_xaf ?? 0)} · {s.offers?.duration_days} jours</Text>
          {s.status === 'expired' && s.offers ? <Button label="Renouveler" onPress={() => router.push(`/checkout/${s.offer_id}` as never)} /> : null}
        </Card>
      ))}
    </Screen>
  );
}
