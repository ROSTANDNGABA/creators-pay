/**
 * history — Historique des paiements (reprise de l'original, refonte kit).
 * Cartes pressables → reçu (/receipt/[paymentId]) ; montant via MoneyText,
 * statut en badge, date + opérateur en méta. Améliorations vs original :
 * date+heure complète, libellé opérateur (providerLabel), état erreur avec
 * réessayer, action « Explorer » sur l'état vide.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  AppHeader,
  Badge,
  CardPressable,
  EmptyState,
  MoneyText,
  Screen,
  Skeleton,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { providerLabel, useMyPayments } from '@/features/usePayments';
import { formatDateTimeFr } from '@/lib/dates';
import { palette, type } from '@/theme';

function statusBadge(p: { status: string }): { label: string; tone: 'success' | 'warning' | 'danger' } {
  if (p.status === 'succeeded') return { label: 'Payé', tone: 'success' };
  if (p.status === 'pending') return { label: 'En attente', tone: 'warning' };
  return { label: 'Non abouti', tone: 'danger' };
}

export default function History() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useMyPayments(user?.id);

  return (
    <Screen scroll contentStyle={styles.content}>
      <AppHeader title="Historique des paiements" showBack onBack={() => router.back()} />

      {isLoading ? (
        <View style={styles.list}>
          <Skeleton height={96} />
          <Skeleton height={96} />
          <Skeleton height={96} />
        </View>
      ) : isError ? (
        <EmptyState
          icon="refresh"
          title="Historique indisponible"
          message="Impossible de charger l'historique. Vérifiez votre connexion puis réessayez."
          action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void refetch() }}
        />
      ) : (data?.length ?? 0) === 0 ? (
        <EmptyState
          icon="receipt_long"
          title="Aucun paiement"
          message="Vos paiements apparaîtront ici."
          action={{ label: 'Explorer', icon: 'explore', onPress: () => router.push('/(tabs)/search' as never) }}
        />
      ) : (
        <View style={styles.list}>
          {data?.map((p) => {
            const badge = statusBadge(p);
            return (
              <CardPressable
                key={p.id}
                padding={16}
                onPress={() => router.push(`/receipt/${p.id}` as never)}
              >
                <View style={styles.payBody}>
                  <View style={styles.payHeader}>
                    <Text style={styles.payName} numberOfLines={1}>
                      {p.subscriptions?.offers?.name ?? 'Abonnement'}
                    </Text>
                    <Badge label={badge.label} tone={badge.tone} dot uppercase={false} />
                  </View>
                  <MoneyText amount={p.amount_xaf} size="sm" />
                  <Text style={styles.payMeta}>
                    {formatDateTimeFr(p.paid_at ?? p.created_at)} · {providerLabel(p.provider)}
                  </Text>
                </View>
              </CardPressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  list: { gap: 12 },
  payBody: { gap: 6 },
  payHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  payName: { ...type.labelLg, color: palette.textPrimary, flex: 1 },
  payMeta: { ...type.bodySm, color: palette.textTertiary },
});
