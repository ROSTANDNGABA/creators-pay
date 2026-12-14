import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  BarChart,
  Button,
  Card,
  EmptyState,
  MetricCard,
  PeriodSelector,
  Screen,
  Skeleton,
  type PeriodOption,
} from '@/components/ui';
import { getCreatorDashboard } from '@/services/walletService';
import { colors, typography } from '@/theme';
import { formatXaf } from '@/utils/format';
import { chartSeries } from '@/utils/revenue';

export default function CreatorDashboardScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<PeriodOption>('30J');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['creator-dashboard'],
    queryFn: getCreatorDashboard,
  });

  if (isLoading) {
    return (
      <Screen>
        <Skeleton height={90} radius={24} />
        <Skeleton height={90} radius={24} />
        <Skeleton height={140} radius={24} />
      </Screen>
    );
  }
  if (error || !data?.ok) {
    return (
      <Screen>
        <EmptyState
          title="Tableau de bord indisponible"
          message={data?.error ?? 'Vérifiez votre connexion puis réessayez.'}
          actionLabel="Réessayer"
          onAction={() => void refetch()}
        />
      </Screen>
    );
  }

  const { totals, wallet } = data;
  const fullSeries = chartSeries(data.series_30d);
  const displayedSeries = period === '7J' ? fullSeries.slice(-7) : fullSeries;

  return (
    <Screen>
      <AppHeader
        onBellPress={() => router.push('/notifications' as Href)}
        onAvatarPress={() => router.push('/profil' as Href)}
      />

      <View style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={typography.headlineLg}>
          Tableau de bord financier
        </Text>
        <View style={{ alignSelf: 'flex-start' }}>
          <Badge label="CRÉATEUR CERTIFIÉ" tone="success" />
        </View>
      </View>

      <PeriodSelector value={period} onChange={setPeriod} />

      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={typography.labelSm}>SOLDE DISPONIBLE</Text>
          <Badge label="Prêt" tone="success" />
        </View>
        <Text testID="available" style={[typography.metricNumLg, { color: colors.success }]}>
          {formatXaf(wallet.available_xaf)}
        </Text>
        <Text style={typography.bodyMd}>{formatXaf(wallet.pending_xaf)} en cours de retrait</Text>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <MetricCard label="Revenu brut" value={formatXaf(totals.gross_xaf)} />
        <MetricCard label="Commission" value={formatXaf(totals.commission_xaf)} tone="failure" />
        <MetricCard label="Revenu net" value={formatXaf(totals.net_xaf)} tone="success" />
        <MetricCard label="Déjà retiré" value={formatXaf(data.withdrawn_xaf)} />
        <MetricCard label="Abonnés actifs" value={String(data.active_subscribers)} />
      </View>

      <Card>
        <BarChart
          title={`Évolution des revenus (${period})`}
          data={displayedSeries}
        />
      </Card>

      <Button label="Retraits et historique" onPress={() => router.push('/(creator)/wallet' as Href)} />
      <Button
        label="Nouveau contenu"
        variant="secondary"
        onPress={() => router.push('/(creator)/new-content' as Href)}
      />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button
          style={{ flex: 1 }}
          label="Mes contenus"
          variant="secondary"
          onPress={() => router.push('/(creator)/contents' as Href)}
        />
        <Button
          style={{ flex: 1 }}
          label="Mes offres"
          variant="secondary"
          onPress={() => router.push('/(creator)/offers' as Href)}
        />
      </View>
    </Screen>
  );
}
