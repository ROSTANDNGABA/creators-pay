import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ContentCard } from '@/components/ContentCard';
import { Icon } from '@/components/ui';
import {
  lightTab,
  TabAvatar,
  TabBadge,
  TabEmpty,
  TabHeader,
  TabIconButton,
  TabPage,
  TabSection,
  TabChip,
  TabSkeleton,
} from '@/components/ui/LightUI';
import { useAuth } from '@/context/AuthContext';
import { useApprovedCreators, useMyProfile } from '@/features/useCreators';
import { useCategories, useRecommendations } from '@/features/useContents';
import { useIsVip } from '@/hooks/useIsVip';
import { type } from '@/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const account = useMyProfile(user?.id);
  const isVip = useIsVip(user?.id);
  const cats = useCategories();
  const creators = useApprovedCreators();
  const recos = useRecommendations();
  const displayName = account.data?.profile?.display_name ?? user?.user_metadata?.display_name ?? user?.email?.split('@')[0] ?? 'Membre';

  return (
    <TabPage>
      <TabHeader
        title={`Bonjour, ${displayName}`}
        subtitle="Les créateurs que vous aimez, au même endroit."
        right={
          <>
            <TabIconButton name="notifications" label="Notifications" onPress={() => router.push('/notifications' as never)} />
            <Pressable onPress={() => router.push('/(tabs)/profile' as never)} accessibilityRole="button" accessibilityLabel="Mon profil">
              <TabAvatar uri={account.data?.profile?.avatar_url ?? user?.user_metadata?.avatar_url} initials={displayName} size={42} />
            </Pressable>
          </>
        }
      />

      {isVip ? (
        <View style={styles.vipBanner}>
          <View style={styles.vipIcon}><Icon name="workspace_premium" size={18} color={lightTab.ink} /></View>
          <View style={styles.vipCopy}><Text style={styles.vipTitle}>Votre communauté grandit</Text><Text style={styles.vipSub}>Vous suivez au moins trois créateurs.</Text></View>
          <TabBadge label="VIP" tone="warning" />
        </View>
      ) : null}

      <View style={styles.categorySection}>
        <TabSection title="Explorer par thème" action="Tout voir" onAction={() => router.push('/(tabs)/search' as never)} />
        {cats.isLoading ? <TabSkeleton height={40} /> : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
            <TabChip label="Tout" active onPress={() => router.push('/(tabs)/search' as never)} />
            {cats.data?.map((category) => (
              <TabChip key={category.id} label={category.name} onPress={() => router.push({ pathname: '/(tabs)/search', params: { category: category.id } } as never)} />
            ))}
          </ScrollView>
        )}
      </View>

      <View style={styles.section}>
        <TabSection title="Une vidéo pour vous" />
        {recos.isLoading ? <TabSkeleton height={210} /> : recos.data?.[0] ? (
          <ContentCard item={recos.data[0]} featured onPress={() => router.push(`/content/${recos.data[0].id}` as never)} />
        ) : null}
      </View>

      <View style={styles.section}>
        <TabSection title="Des créateurs à suivre" action="Découvrir" onAction={() => router.push('/(tabs)/search' as never)} />
        {creators.isLoading ? (
          <View style={styles.creatorRail}><TabSkeleton width={148} height={154} /><TabSkeleton width={148} height={154} /></View>
        ) : creators.error ? (
          <TabEmpty icon="group" title="Créateurs indisponibles" message="Vérifiez votre connexion puis réessayez." />
        ) : creators.data?.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.creatorRail}>
            {creators.data.map((creator) => (
              <Pressable key={creator.id} style={({ pressed }) => [styles.creatorCard, pressed && styles.pressed]} onPress={() => router.push(`/creator/${creator.id}` as never)}>
                <TabAvatar uri={creator.profiles?.avatar_url} initials={creator.username} size={58} />
                <Text style={styles.creatorName} numberOfLines={1}>{creator.profiles?.display_name ?? creator.username}</Text>
                <Text style={styles.creatorHandle} numberOfLines={1}>@{creator.username}</Text>
                <View style={styles.creatorArrow}><Icon name="arrow_outward" size={15} color={lightTab.ink} /></View>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <TabEmpty icon="group" title="La scène se construit" message="Les nouveaux créateurs apparaîtront ici." />
        )}
      </View>

      {recos.isLoading || recos.error || (recos.data?.length ?? 0) > 1 ? (
        <View style={styles.section}>
          <TabSection title="Plus à regarder" action="Explorer" onAction={() => router.push('/(tabs)/search' as never)} />
          {recos.isLoading ? (
            <View style={styles.recoColumn}><TabSkeleton height={104} /><TabSkeleton height={104} /></View>
          ) : recos.error ? (
            <TabEmpty icon="refresh" title="Contenus indisponibles" message="Vérifiez votre connexion puis réessayez." />
          ) : (
            <View style={styles.recoColumn}>
              {recos.data?.slice(1).map((item) => <ContentCard key={item.id} item={item} onPress={() => router.push(`/content/${item.id}` as never)} />)}
            </View>
          )}
        </View>
      ) : null}
    </TabPage>
  );
}

const styles = StyleSheet.create({
  section: { gap: 14 },
  categorySection: { gap: 12 },
  chipRail: { gap: 8, paddingRight: 20 },
  creatorRail: { gap: 12, paddingRight: 20 },
  creatorCard: { width: 148, minHeight: 154, padding: 15, borderRadius: 22, backgroundColor: lightTab.soft, gap: 8, justifyContent: 'center' },
  creatorName: { ...type.labelLg, color: lightTab.ink },
  creatorHandle: { ...type.bodySm, color: lightTab.muted },
  creatorArrow: { position: 'absolute', top: 12, right: 12, width: 28, height: 28, borderRadius: 14, backgroundColor: lightTab.bg, alignItems: 'center', justifyContent: 'center' },
  recoColumn: { gap: 12 },
  vipBanner: { minHeight: 76, borderRadius: 22, padding: 14, backgroundColor: lightTab.soft, flexDirection: 'row', alignItems: 'center', gap: 11 },
  vipIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: lightTab.bg, alignItems: 'center', justifyContent: 'center' },
  vipCopy: { flex: 1, gap: 3 },
  vipTitle: { ...type.labelLg, color: lightTab.ink },
  vipSub: { ...type.bodySm, color: lightTab.muted },
  pressed: { opacity: 0.74 },
});
