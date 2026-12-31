import React, { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { Icon } from '@/components/ui';
import { lightTab, TabAvatar, TabButton, TabEmpty, TabHeader, TabIconButton, TabPage, TabPanel } from '@/components/ui/LightUI';
import { useAuth } from '@/context/AuthContext';
import { useCreatorDashboard } from '@/features/useWallet';
import { useMyProfile } from '@/features/useCreators';
import { formatXaf } from '@/lib/format';
import { useSessionStore } from '@/store/session';
import { type } from '@/theme';

export default function StudioScreen() {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();
  const account = useMyProfile(userId);
  const sessionCreator = useSessionStore((state) => state.creator);
  const creatorProfile = account.data?.creator ?? null;
  // The approval screen reads this same server profile. Treat an approved profile
  // as authoritative even if the Zustand session snapshot has not caught up yet.
  const creator = creatorProfile?.status === 'approved'
    ? creatorProfile
    : sessionCreator?.status === 'approved'
      ? sessionCreator
      : creatorProfile ?? sessionCreator;
  const dashboard = useCreatorDashboard(creator?.status === 'approved');

  useEffect(() => {
    if (creatorProfile?.status !== 'approved') return;
    const current = useSessionStore.getState();
    if (current.creator?.id === creatorProfile.id && current.creator.status === 'approved') return;
    current.setProfileInfo({
      creator: { id: creatorProfile.id, status: 'approved' },
      suspended: current.suspended,
    });
  }, [creatorProfile]);

  // Une validation peut être faite depuis l'administration pendant que la session
  // mobile reste ouverte. Relire le statut quand l'utilisateur revient dans Studio.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      void (async () => {
        try {
          await refreshProfile();
          if (!active || !userId) return;

          await queryClient.invalidateQueries({ queryKey: ['my-profile', userId] });
          if (useSessionStore.getState().creator?.status === 'approved') {
            await queryClient.invalidateQueries({ queryKey: ['creator-dashboard'] });
          }
        } catch (error) {
          console.warn('Impossible d’actualiser le statut créateur.', error);
        }
      })();

      return () => {
        active = false;
      };
    }, [queryClient, refreshProfile, userId])
  );
  const header = (
    <TabHeader
      title="Votre studio"
      subtitle="Vos contenus et vos revenus, en un coup d’œil."
      right={
        <>
          <TabIconButton name="notifications" label="Notifications" onPress={() => router.push('/notifications' as never)} />
          <Pressable onPress={() => router.push('/(tabs)/profile' as never)} accessibilityRole="button" accessibilityLabel="Mon profil">
            <TabAvatar uri={account.data?.profile?.avatar_url ?? user?.user_metadata?.avatar_url} initials={user?.email?.slice(0, 2)} />
          </Pressable>
        </>
      }
    />
  );

  if (creator?.status === 'pending') {
    return <TabPage>{header}<TabEmpty icon="hourglass_top" title="Votre demande est à l’étude" message="Nous vérifions votre profil créateur. Vous pourrez publier dès sa validation." action={<TabButton label="Suivre ma demande" variant="secondary" onPress={() => router.push('/become-creator' as never)} />} /></TabPage>;
  }

  if (creator?.status !== 'approved') {
    return <TabPage>{header}<TabPanel style={styles.introCard}><View style={styles.creatorIcon}><Icon name="videocam" size={24} color={lightTab.ink} /></View><Text style={styles.introTitle}>Faites de vos vidéos un revenu</Text><Text style={styles.introText}>Publiez vos contenus YouTube et recevez le soutien de votre communauté.</Text><TabButton label="Devenir créateur" icon="arrow_forward" onPress={() => router.push('/become-creator' as never)} /></TabPanel></TabPage>;
  }

  if (dashboard.isLoading) {
    return <TabPage>{header}<TabPanel style={styles.loadingCard}><View style={styles.loadingLine} /><View style={styles.loadingLine} /><View style={styles.loadingLineShort} /></TabPanel><TabPanel style={styles.loadingCard}><View style={styles.loadingLine} /><View style={styles.loadingLineShort} /></TabPanel></TabPage>;
  }

  if (dashboard.error || !dashboard.data?.ok) {
    const queryError = dashboard.error as ({ message?: string; code?: string } | null);
    const errorMessage = dashboard.data?.error
      ?? (queryError?.code
        ? `Le tableau de bord a échoué (code ${queryError.code}). ${queryError.message ?? ''}`.trim()
        : queryError?.message)
      ?? 'Le tableau de bord n’a pas pu charger ses données. Réessaie.';
    return <TabPage>{header}<TabEmpty icon="query_stats" title="Vos données ne sont pas disponibles" message={errorMessage} action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void dashboard.refetch()} />} /></TabPage>;
  }

  const { wallet, totals } = dashboard.data;
  return (
    <TabPage>
      {header}
      <TabPanel style={styles.balanceCard}>
        <View style={styles.balanceTop}><Text style={styles.balanceLabel}>Solde disponible</Text><View style={styles.balanceIcon}><Icon name="account_balance_wallet" size={18} color={lightTab.ink} /></View></View>
        <Text style={styles.balanceValue}>{formatXaf(wallet.available_xaf)}</Text>
        <Text style={styles.balanceHint}>Montant retirable vers votre Mobile Money</Text>
      </TabPanel>

      <View style={styles.statsRow}>
        <TabPanel style={styles.statCard}><View style={styles.statIcon}><Icon name="trending_up" size={17} color={lightTab.ink} /></View><Text style={styles.statLabel}>Revenu net · 30 jours</Text><Text style={styles.statValue}>{formatXaf(totals.net_xaf)}</Text></TabPanel>
        <TabPanel style={styles.statCard}><View style={styles.statIcon}><Icon name="groups" size={17} color={lightTab.ink} /></View><Text style={styles.statLabel}>Abonnés actifs</Text><Text style={styles.statValue}>{dashboard.data.active_subscribers}</Text></TabPanel>
      </View>

      <TabButton label="Publier un contenu" icon="add" onPress={() => router.push('/(creator)/new-content' as never)} />
      <View style={styles.actions}>
        <TabButton label="Mon tableau de bord" icon="query_stats" variant="secondary" style={styles.actionButton} onPress={() => router.push('/(creator)/dashboard' as never)} />
        <TabButton label="Mes contenus" icon="video_library" variant="secondary" style={styles.actionButton} onPress={() => router.push('/(creator)/contents' as never)} />
        <TabButton label="Mes offres" icon="sell" variant="secondary" style={styles.actionButton} onPress={() => router.push('/(creator)/offers' as never)} />
        <TabButton label="Retraits" icon="payments" variant="secondary" style={styles.actionButton} onPress={() => router.push('/(creator)/wallet' as never)} />
      </View>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  introCard: { padding: 22, gap: 12 },
  creatorIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: lightTab.soft, alignItems: 'center', justifyContent: 'center' },
  introTitle: { ...type.headlineSm, color: lightTab.ink },
  introText: { ...type.bodyMd, color: lightTab.muted, lineHeight: 22 },
  loadingCard: { gap: 14 },
  loadingLine: { height: 18, borderRadius: 9, backgroundColor: lightTab.soft },
  loadingLineShort: { width: '62%', height: 18, borderRadius: 9, backgroundColor: lightTab.soft },
  balanceCard: { padding: 20, gap: 8 },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabel: { ...type.labelMd, color: lightTab.muted },
  balanceIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: lightTab.soft, alignItems: 'center', justifyContent: 'center' },
  balanceValue: { ...type.metricMd, color: lightTab.ink, fontSize: 29 },
  balanceHint: { ...type.bodySm, color: lightTab.muted },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, padding: 14, gap: 8 },
  statIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: lightTab.soft, alignItems: 'center', justifyContent: 'center' },
  statLabel: { ...type.bodySm, color: lightTab.muted },
  statValue: { ...type.labelLg, color: lightTab.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionButton: { width: '48%', paddingHorizontal: 10 },
});
