import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { lightTab, TabAvatar, TabBadge, TabButton, TabEmpty, TabHeader, TabIconButton, TabPage, TabPanel, TabSegmented, TabSkeleton } from '@/components/ui/LightUI';
import { useAuth } from '@/context/AuthContext';
import { splitSubscriptions, useMySubscriptions } from '@/features/useSubscriptions';
import { daysLeft, formatDateFr } from '@/lib/dates';
import { formatXaf } from '@/lib/format';
import { type } from '@/theme';
import type { Subscription } from '@/types/database';

function SubscriptionPanel({ sub, onPress, past = false, onRenew }: { sub: Subscription; onPress?: () => void; past?: boolean; onRenew?: () => void }) {
  const expired = sub.status === 'expired';
  const card = (
    <TabPanel style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardTitleGroup}>
          <View style={styles.creatorIdentity}>
            <TabAvatar uri={sub.offers?.creators?.profiles?.avatar_url} initials={sub.offers?.creators?.username} size={44} />
            <View style={styles.cardTitleGroup}>
              <Text style={styles.offerName} numberOfLines={1}>{sub.offers?.name ?? 'Offre'}</Text>
              <Text style={styles.creatorName} numberOfLines={1}>@{sub.offers?.creators?.username ?? 'créateur'}</Text>
            </View>
          </View>
        </View>
        <TabBadge label={past ? (expired ? 'Expiré' : 'Annulé') : 'Actif'} tone={past ? (expired ? 'warning' : 'danger') : 'success'} />
      </View>
      {past ? (
        <View style={styles.footer}>
          <Text style={styles.price}>{formatXaf(sub.offers?.price_xaf ?? 0)}</Text>
          <Text style={styles.meta}>{sub.offers?.duration_days ?? 0} jours</Text>
        </View>
      ) : (
        <View style={styles.expiryRow}>
          <Text style={styles.meta}>Expire le {formatDateFr(sub.expires_at)}</Text>
          <View style={styles.days}><Text style={styles.daysValue}>{daysLeft(sub.expires_at) ?? '—'}</Text><Text style={styles.meta}>jours restants</Text></View>
        </View>
      )}
      {past && expired && onRenew ? <TabButton label="Renouveler" icon="restart_alt" onPress={onRenew} /> : null}
    </TabPanel>
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ouvrir l’offre ${sub.offers?.name ?? ''}`} style={({ pressed }) => pressed && styles.pressed}>{card}</Pressable> : card;
}

export default function SubscriptionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const subscriptions = useMySubscriptions(user?.id);
  const [tabIndex, setTabIndex] = useState(0);
  const { active, past } = splitSubscriptions(subscriptions.data);
  const list = tabIndex === 0 ? active : past;

  return (
    <TabPage>
      <TabHeader title="Mes abonnements" subtitle="Retrouvez les créateurs que vous suivez." right={<TabIconButton name="receipt_long" label="Historique des paiements" onPress={() => router.push('/history' as never)} />} />
      {subscriptions.isLoading ? (
        <View style={styles.list}><TabSkeleton height={150} /><TabSkeleton height={150} /></View>
      ) : subscriptions.error ? (
        <TabEmpty icon="refresh" title="Abonnements indisponibles" message="Vérifiez votre connexion puis réessayez." action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void subscriptions.refetch()} />} />
      ) : !subscriptions.data?.length ? (
        <TabEmpty icon="star" title="Votre espace est prêt" message="Abonnez-vous à un créateur pour retrouver ici ses vidéos et ses nouveautés." action={<TabButton label="Découvrir les créateurs" icon="explore" onPress={() => router.push('/(tabs)/search' as never)} />} />
      ) : (
        <>
          <TabSegmented items={[{ label: 'En cours', count: active.length }, { label: 'Passés', count: past.length }]} selected={tabIndex} onChange={setTabIndex} />
          {!list.length ? (
            <TabEmpty icon={tabIndex === 0 ? 'check_circle' : 'history'} title={tabIndex === 0 ? 'Aucun abonnement actif' : 'Aucun abonnement passé'} message={tabIndex === 0 ? 'Les abonnements en cours apparaîtront ici.' : 'Vos anciens abonnements apparaîtront ici.'} />
          ) : (
            <View style={styles.list}>
              {list.map((subscription) => {
                if (tabIndex === 0) {
                  const creatorId = subscription.offers?.creator_id;
                  return <SubscriptionPanel key={subscription.id} sub={subscription} onPress={creatorId ? () => router.push(`/creator/${creatorId}` as never) : undefined} />;
                }
                return <SubscriptionPanel key={subscription.id} sub={subscription} past onRenew={() => router.push(`/checkout/${subscription.offer_id}` as never)} />;
              })}
            </View>
          )}
        </>
      )}
    </TabPage>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  card: { gap: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  cardTitleGroup: { flex: 1, gap: 4 },
  creatorIdentity: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  offerName: { ...type.headlineSm, color: lightTab.ink },
  creatorName: { ...type.bodySm, color: lightTab.muted },
  expiryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: lightTab.line, paddingTop: 12 },
  days: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  daysValue: { ...type.metricSm, color: lightTab.ink },
  meta: { ...type.bodySm, color: lightTab.muted },
  footer: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  price: { ...type.labelLg, color: lightTab.ink },
  pressed: { opacity: 0.78 },
});
