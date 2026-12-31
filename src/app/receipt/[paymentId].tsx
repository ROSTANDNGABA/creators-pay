/**
 * receipt/[paymentId] — Reçu de paiement (maquette Stitch « confirmation_de_paiement »).
 * Reçu UNITAIRE via usePaymentReceipt (fixe l’ancien chargement des 100 paiements
 * + find(), fragile juste après création). Écran de destination : le post-paiement
 * (replace vers ici ou /(tabs)/subscriptions) est géré par le checkout — ici,
 * Partager (Share + buildReceiptText, action unique de l’original) + Fermer.
 */
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Badge,
  Button,
  Card,
  EmptyState,
  GradientRail,
  MoneyText,
  Screen,
  Skeleton,
  useToast,
} from '@/components/ui';
import { providerLabel, usePaymentReceipt } from '@/features/usePayments';
import { formatDateTimeFr } from '@/lib/dates';
import { palette, type } from '@/theme';
import { buildReceiptText } from '@/utils/receipt';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={2} selectable>
        {value}
      </Text>
    </View>
  );
}

export default function ReceiptScreen() {
  const { paymentId } = useLocalSearchParams<{ paymentId: string }>();
  const router = useRouter();
  const toast = useToast();

  const receiptQuery = usePaymentReceipt(paymentId);
  const p = receiptQuery.data ?? null;

  async function shareReceipt() {
    if (!p) return;
    try {
      await Share.share({ message: buildReceiptText(p) });
    } catch {
      toast.show('Partage indisponible sur cet appareil.', 'danger');
    }
  }

  if (receiptQuery.isLoading) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Reçu" showBack onBack={() => router.back()} />
        <Skeleton height={230} rounded="card" />
        <Skeleton height={56} rounded="pill" />
        <Skeleton height={48} rounded="pill" />
      </Screen>
    );
  }

  if (receiptQuery.isError) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Reçu" showBack onBack={() => router.back()} />
        <EmptyState
          icon="refresh"
          title="Chargement impossible"
          message="Vérifiez votre connexion puis réessayez."
          action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void receiptQuery.refetch() }}
        />
      </Screen>
    );
  }

  if (!p) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Reçu" showBack onBack={() => router.back()} />
        <EmptyState icon="receipt_long" title="Reçu introuvable" message="Ce paiement n’existe plus ou n’est pas accessible." />
      </Screen>
    );
  }

  const succeeded = p.status === 'succeeded';
  const pending = p.status === 'pending';

  return (
    <Screen scroll contentStyle={styles.content}>
      <AppHeader title="Reçu" showBack onBack={() => router.back()} />

      <Card radiusSize="cardLg" padding={20} glow={succeeded ? 'success' : 'none'}>
        <GradientRail />
        <View style={styles.cardCol}>
          {succeeded ? (
            <Badge label="Payé" tone="success" dot />
          ) : pending ? (
            <Badge label="En attente" tone="warning" dot />
          ) : (
            <Badge label="Non abouti" tone="danger" dot />
          )}

          <View testID="receipt-amount">
            <MoneyText amount={p.amount_xaf} size="lg" />
          </View>

          <View style={styles.rows}>
            <Row label="Offre" value={p.subscriptions?.offers?.name ?? '—'} />
            <Row
              label="Créateur"
              value={p.subscriptions?.offers?.creators?.username ? `@${p.subscriptions?.offers?.creators.username}` : '—'}
            />
            <Row label="Date" value={formatDateTimeFr(p.paid_at ?? p.created_at)} />
            <Row label="Moyen de paiement" value={providerLabel(p.provider)} />
            <Row label="Référence" value={p.provider_reference ?? '—'} />
          </View>
        </View>
      </Card>

      <Button label="Partager le reçu" icon="share" variant="secondary" full onPress={() => void shareReceipt()} />
      <Button label="Fermer" variant="ghost" full onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  cardCol: { gap: 12 },
  rows: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  rowLabel: { ...type.bodyMd, color: palette.textTertiary },
  rowValue: { ...type.labelLg, color: palette.textPrimary, flexShrink: 1, textAlign: 'right' },
});
