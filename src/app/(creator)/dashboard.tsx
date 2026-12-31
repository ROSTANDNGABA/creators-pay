
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  AppHeader,
  Avatar,
  BarChart,
  Button,
  Card,
  EmptyState,
  Icon,
  MetricCard,
  MoneyText,
  Screen,
  SectionHeader,
  SegmentedTabs,
  Skeleton,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useMyProfile } from '@/features/useCreators';
import { useCreatorDashboard } from '@/features/useWallet';
import { PERIODS, type PeriodKey } from '@/lib/constants';
import { formatXaf } from '@/lib/format';
import { chartSeries } from '@/utils/revenue';
import { palette, radius, type } from '@/theme';

export default function CreatorDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const profile = useMyProfile(user?.id);
  const { data, isLoading, error, refetch } = useCreatorDashboard();
  const [period, setPeriod] = useState<PeriodKey>('30d');

  if (isLoading) {
    return (
      <Screen scroll>
        <AppHeader title="Espace Créateur" />
        <Skeleton height={90} style={styles.skeletonCard} />
        <Skeleton height={90} style={styles.skeletonCard} />
        <Skeleton height={140} style={styles.skeletonCard} />
      </Screen>
    );
  }

  if (error || !data?.ok) {
    return (
      <Screen scroll>
        <AppHeader title="Espace Créateur" />
        <EmptyState
          icon="query_stats"
          title="Tableau de bord indisponible"
          message={data?.error ?? 'Vérifiez votre connexion puis réessayez.'}
          action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void refetch() }}
        />
      </Screen>
    );
  }

  const periodIndex = Math.max(PERIODS.findIndex((p) => p.key === period), 0);
  const periodLabel = PERIODS[periodIndex]?.label ?? '';

  const full = chartSeries(data.series_30d);
  const values = period === '7d' ? full.values.slice(-7) : full.values;
  const labels = period === '7d' ? full.labels.slice(-7) : full.labels;
  const peakIndex = values.length > 0 ? values.indexOf(Math.max(...values)) : undefined;

  const { totals, wallet } = data;

  return (
    <Screen scroll>
      <AppHeader
        title="Espace Créateur"
        right={
          <>
            <Pressable
              onPress={() => router.push('/notifications' as never)}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              style={styles.headerIconBtn}
            >
              <Icon name="notifications" size={20} color={palette.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/profile' as never)}
              accessibilityRole="button"
              accessibilityLabel="Profil"
              style={styles.headerIconBtn}
            >
              <Avatar uri={profile.data?.profile?.avatar_url ?? user?.user_metadata?.avatar_url ?? undefined} initials={profile.data?.profile?.display_name ?? user?.email?.slice(0, 2)} size={32} />
            </Pressable>
          </>
        }
      />

      {/* Solde disponible (RPC creator_dashboard.wallet) */}
      <Card level="default" radiusSize="cardLg" glow="success" style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Solde disponible</Text>
        <View testID="available">
          <MoneyText amount={wallet.available_xaf} size="lg" color={palette.success} />
        </View>
        <Text style={styles.balancePending}>
          {formatXaf(wallet.pending_xaf)} en cours de validation
        </Text>
      </Card>

      {/* Périodes d'analyse */}
      <SegmentedTabs
        items={PERIODS.map((p) => ({ label: p.label }))}
        activeIndex={periodIndex}
        onChange={(i) => {
          const next = PERIODS[i];
          if (next) setPeriod(next.key);
        }}
      />

      {/* KPI — 2 rangées flex */}
      <View style={styles.metricsRow}>
        <MetricCard label="Revenu brut" value={formatXaf(totals.gross_xaf)} icon="trending_up" tone="primary" />
        <MetricCard
          label="Commission"
          value={formatXaf(totals.commission_xaf)}
          icon="percent"
          tone="warning"
          hint="Prélevée par la plateforme"
        />
        <MetricCard label="Revenu net" value={formatXaf(totals.net_xaf)} icon="savings" tone="success" />
      </View>
      <View style={styles.metricsRow}>
        <MetricCard label="Déjà retiré" value={formatXaf(data.withdrawn_xaf)} icon="account_balance" />
        <MetricCard label="Abonnés actifs" value={String(data.active_subscribers)} icon="groups" tone="primary" />
      </View>

      {/* Évolution des revenus */}
      <Card level="default" style={styles.chartCard}>
        <SectionHeader title={`Évolution des revenus (${periodLabel})`} accent={palette.success} />
        <BarChart values={values} labels={labels} peakIndex={peakIndex} />
      </Card>

      {/* Actions */}
      <Button
        label="Retraits et historique"
        icon="account_balance_wallet"
        full
        onPress={() => router.push('/(creator)/wallet' as never)}
      />
      <Button
        label="Nouveau contenu"
        variant="secondary"
        icon="add"
        full
        onPress={() => router.push('/(creator)/new-content' as never)}
      />
      <View style={styles.actionsRow}>
        <Button
          label="Mes contenus"
          variant="secondary"
          style={styles.halfBtn}
          onPress={() => router.push('/(creator)/contents' as never)}
        />
        <Button
          label="Mes offres"
          variant="secondary"
          style={styles.halfBtn}
          onPress={() => router.push('/(creator)/offers' as never)}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonCard: { borderRadius: radius.cardLg },
  balanceCard: { gap: 6 },
  balanceLabel: { ...type.labelMd, color: palette.textTertiary },
  balancePending: { ...type.bodySm, color: palette.textTertiary },
  metricsRow: { flexDirection: 'row', gap: 12 },
  chartCard: { gap: 12 },
  actionsRow: { flexDirection: 'row', gap: 12 },
  halfBtn: { flex: 1 },
});
