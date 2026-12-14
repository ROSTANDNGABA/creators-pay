import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Text, View } from 'react-native';
import { Badge, Card, EmptyState, Screen, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { getMyPayments } from '@/services/subscriptionService';
import { colors, figureStyle, typography } from '@/theme';
import { formatDateFr, formatXaf } from '@/utils/format';

export default function HistoryScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { data, isLoading, error } = useQuery({ queryKey: ['payments', user?.id], queryFn: () => getMyPayments(user!.id), enabled: !!user });
  return (
    <Screen>
      {isLoading ? <Skeleton height={80} radius={24} /> : null}
      {error ? <Text style={[typography.muted, { color: colors.failure }]}>Impossible de charger l’historique.</Text> : null}
      {data?.length === 0 ? <EmptyState title="Aucun paiement" message="Vos paiements apparaîtront ici." /> : null}
      {data?.map((p) => (
        <Card key={p.id} onPress={() => router.push(`/receipt/${p.id}` as never)} accessibilityLabel={`Paiement ${formatXaf(p.amount_xaf)}`} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={typography.h3}>{p.subscriptions?.offers?.name ?? 'Abonnement'}</Text>
            <Text style={[figureStyle, { color: colors.text }]}>{formatXaf(p.amount_xaf)}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={typography.muted}>{formatDateFr(p.paid_at ?? p.created_at)}</Text>
            <Badge label={p.status === 'succeeded' ? 'Payé' : p.status === 'pending' ? 'En attente' : 'Non abouti'} tone={p.status === 'succeeded' ? 'success' : p.status === 'pending' ? 'pending' : 'failure'} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
