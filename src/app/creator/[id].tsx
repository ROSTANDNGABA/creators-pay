/**
 * creator/[id] — Profil créateur public (maquette Stitch « profil_cr_ateur_offres_d_abonnement »).
 * Données réelles uniquement : useCreator + getCreatorOffers(activeOnly) +
 * usePublishedContents({creatorId}). Aucune stat fabriquée (abonnés, avis 5.0,
 * badge PRO, « En ligne » bannis) — seuls les compteurs d'offres et de contenus
 * publiés, dérivés des données chargées.
 * Bannière : ImageBackground si banner_url ; sinon approximation RN du dégradé
 * alpha.primary12 → surface (jamais via.placeholder.com).
 */
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';

import { ContentCard } from '@/components/ContentCard';
import {
  AppHeader,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  MoneyText,
  Screen,
  SegmentedTabs,
  Skeleton,
} from '@/components/ui';
import { usePublishedContents } from '@/features/useContents';
import { useCreator } from '@/features/useCreators';
import { getCreatorOffers } from '@/services/offerService';
import { alpha, palette, spacing, type } from '@/theme';
import type { Content, Offer } from '@/types/database';

/** Initiales de repli (Avatar sans photo) : 2 premières lettres du nom affiché. */
function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

type Tab = 'offers' | 'contents';

export default function CreatorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('offers');

  const creatorQuery = useCreator(id);
  const offersQuery = useQuery({
    queryKey: ['creator-offers', id ?? ''],
    queryFn: () => getCreatorOffers(id as string, true),
    enabled: !!id,
  });
  const contentsQuery = usePublishedContents({ creatorId: id });

  const creator = creatorQuery.data ?? null;
  const offers: Offer[] = offersQuery.data ?? [];
  const contents: Content[] = contentsQuery.data ?? [];

  if (creatorQuery.isLoading) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Créateur" showBack onBack={() => router.back()} />
        <Skeleton height={140} rounded="card" style={styles.bannerSkeleton} />
        <View style={styles.identitySkeletonRow}>
          <Skeleton width={80} height={80} rounded="pill" />
          <View style={styles.identitySkeletonTexts}>
            <Skeleton height={22} width={160} />
            <Skeleton height={14} width={120} />
          </View>
        </View>
        <Skeleton height={44} rounded="pill" />
        <Skeleton height={160} rounded="card" />
        <Skeleton height={160} rounded="card" />
      </Screen>
    );
  }

  if (creatorQuery.isError) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Créateur" showBack onBack={() => router.back()} />
        <EmptyState
          icon="refresh"
          title="Chargement impossible"
          message="Vérifiez votre connexion puis réessayez."
          action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void creatorQuery.refetch() }}
        />
      </Screen>
    );
  }

  if (!creator) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Créateur" showBack onBack={() => router.back()} />
        <EmptyState
          icon="person"
          title="Créateur introuvable"
          message="Ce profil n’existe plus ou n’est pas accessible."
          action={{ label: 'Retour', icon: 'arrow_back', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const verified = creator.status === 'approved';
  const displayName = creator.profiles?.display_name ?? creator.username;

  return (
    <Screen scroll contentStyle={styles.content}>
      <AppHeader title="Créateur" showBack onBack={() => router.back()} />

      <View style={styles.heroCol}>
        {creator.banner_url ? (
          <ImageBackground
            source={{ uri: creator.banner_url }}
            style={styles.banner}
            imageStyle={styles.bannerImage}
            accessibilityLabel="Bannière du créateur"
          >
            <View style={styles.bannerOverlay} />
          </ImageBackground>
        ) : (
          // Approximation RN du dégradé maquette : fond alpha.primary12 fondu vers la surface.
          <View style={styles.bannerFallback}>
            <View style={styles.bannerFallbackFade} />
          </View>
        )}

        <View style={styles.identity}>
          <Avatar
            uri={creator.profiles?.avatar_url ?? undefined}
            initials={initialsOf(displayName)}
            size={80}
            verified={verified}
          />
          <View style={styles.identityTexts}>
            <Text style={styles.username} numberOfLines={1}>
              @{creator.username}
            </Text>
            <Text style={styles.displayName} numberOfLines={1}>
              {displayName}
            </Text>
            {creator.description ? (
              <Text style={styles.bio} numberOfLines={3}>
                {creator.description}
              </Text>
            ) : null}
          </View>
        </View>

        {verified ? <Badge label="Créateur vérifié" tone="success" icon="verified" /> : null}
      </View>

      <SegmentedTabs
        items={[
          { label: 'Offres', icon: 'sell', count: offers.length },
          { label: 'Contenus', icon: 'video_library', count: contents.length },
        ]}
        activeIndex={tab === 'offers' ? 0 : 1}
        onChange={(i) => setTab(i === 0 ? 'offers' : 'contents')}
      />

      {tab === 'offers' ? (
        offersQuery.isLoading ? (
          <View style={styles.stack}>
            <Skeleton height={170} rounded="card" />
            <Skeleton height={170} rounded="card" />
          </View>
        ) : offersQuery.isError ? (
          <EmptyState
            icon="refresh"
            title="Chargement impossible"
            message="Les offres de ce créateur n’ont pas pu être chargées."
            action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void offersQuery.refetch() }}
          />
        ) : offers.length === 0 ? (
          <EmptyState icon="sell" title="Aucune offre pour le moment" message="Ce créateur n’a pas encore publié d’offre d’abonnement." />
        ) : (
          <View style={styles.stack}>
            {offers.map((offer, index) => (
              <Card
                key={offer.id}
                level={index === 0 ? 'high' : 'default'}
                glow={index === 0 ? 'primary' : 'none'}
                padding={18}
              >
                <View style={styles.offerCol}>
                  <View style={styles.offerHead}>
                    <Text style={styles.offerName} numberOfLines={1}>
                      {offer.name}
                    </Text>
                    {index === 0 ? <Badge label="Recommandé" tone="primarySolid" icon="bolt" /> : null}
                  </View>
                  {offer.description ? (
                    <Text style={styles.offerDescription} numberOfLines={2}>
                      {offer.description}
                    </Text>
                  ) : null}
                  <View style={styles.priceRow}>
                    <MoneyText amount={offer.price_xaf} size="md" />
                    <Text style={styles.priceMeta}>/ {offer.duration_days} jours</Text>
                  </View>
                  <Button
                    label="S'abonner maintenant"
                    icon="payments"
                    full
                    onPress={() => router.push(`/checkout/${offer.id}` as never)}
                  />
                </View>
              </Card>
            ))}
          </View>
        )
      ) : contentsQuery.isLoading ? (
        <View style={styles.stack}>
          <Skeleton height={100} rounded="card" />
          <Skeleton height={100} rounded="card" />
        </View>
      ) : contentsQuery.isError ? (
        <EmptyState
          icon="refresh"
          title="Chargement impossible"
          message="Les contenus de ce créateur n’ont pas pu être chargés."
          action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void contentsQuery.refetch() }}
        />
      ) : contents.length === 0 ? (
        <EmptyState icon="video_library" title="Aucun contenu publié" message="Les publications de ce créateur apparaîtront ici." />
      ) : (
        <View style={styles.stack}>
          {contents.map((item) => (
            <ContentCard key={item.id} item={item} onPress={() => router.push(`/content/${item.id}` as never)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  heroCol: { gap: 12 },
  banner: { height: 140, marginHorizontal: -spacing.screenH },
  bannerImage: { resizeMode: 'cover' },
  bannerOverlay: { ...StyleSheet.absoluteFill, backgroundColor: palette.surface, opacity: 0.35 },
  bannerFallback: {
    height: 120,
    marginHorizontal: -spacing.screenH,
    backgroundColor: alpha.primary12,
    overflow: 'hidden',
  },
  bannerFallbackFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 48,
    backgroundColor: palette.surface,
    opacity: 0.45,
  },
  bannerSkeleton: { marginHorizontal: -spacing.screenH },
  identitySkeletonRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  identitySkeletonTexts: { gap: 6 },
  identity: { marginTop: -52, flexDirection: 'row', alignItems: 'center', gap: 14 },
  identityTexts: { flex: 1, gap: 2 },
  username: { ...type.headlineSm, color: palette.primary },
  displayName: { ...type.bodyMd, color: palette.textSecondary },
  bio: { ...type.bodyMd, color: palette.textTertiary },
  stack: { gap: 12 },
  offerCol: { gap: 10 },
  offerHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  offerName: { ...type.labelLg, color: palette.textPrimary, flex: 1 },
  offerDescription: { ...type.bodySm, color: palette.textTertiary },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  priceMeta: { ...type.bodySm, color: palette.textTertiary },
});
