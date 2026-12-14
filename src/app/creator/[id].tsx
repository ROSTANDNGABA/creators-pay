import { ContentCard } from '@/components/ContentCard';
import { Button } from '@/components/ui';
import { getPublishedContents } from '@/services/contentService';
import { getCreatorById } from '@/services/creatorService';
import { getCreatorOffers } from '@/services/offerService';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Content, Creator, Offer } from '@/types/database';
import { formatCurrency } from '@/utils/currency';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

/**
 * Écran Profil créateur Obsidian Kinetic :
 * - Bannière avec gradient overlay
 * - Avatar 80px avec badge vérifié
 * - Métriques (vidéos, abonnés, avis)
 * - Tabs (Offres, Contenus)
 * - Cartes offres avec dégradé violet
 */
export default function CreatorPublicScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [creator, setCreator] = useState<Creator | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'offers' | 'contents'>('offers');

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [c, offs, cnts] = await Promise.all([
        getCreatorById(id),
        getCreatorOffers(id, true),
        getPublishedContents({ creatorId: id }),
      ]);
      setCreator(c);
      setOffers(offs);
      setContents(cnts);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!creator) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Créateur introuvable.</Text>
      </View>
    );
  }

  const verified = creator.status === 'approved';
  const displayName = creator.profiles?.display_name || creator.username;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Bannière + Header */}
      <View style={styles.bannerContainer}>
        <ImageBackground
          source={{ uri: creator.banner_url || 'https://via.placeholder.com/400x176/131313/7657f6?text=Banner' }}
          style={styles.banner}
          imageStyle={styles.bannerImage}
        >
          <View style={styles.bannerOverlay} />
        </ImageBackground>

        {/* Actions top (Share, Bookmark) */}
        <View style={styles.topActions}>
          <Pressable style={styles.actionButton} accessibilityLabel="Partager">
            <MaterialCommunityIcons name="share-variant" size={18} color={colors.text} />
          </Pressable>
          <Pressable style={styles.actionButton} accessibilityLabel="Favori">
            <MaterialCommunityIcons name="bookmark-outline" size={18} color={colors.text} />
          </Pressable>
        </View>

        {/* Identity overlay */}
        <View style={styles.identityOverlay}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarContainer}>
              {creator.profiles?.avatar_url ? (
                <Image source={{ uri: creator.profiles.avatar_url }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, { backgroundColor: colors.card }]}>
                  <MaterialCommunityIcons name="account" size={40} color={colors.primary} />
                </View>
              )}
              {verified && (
                <View style={styles.verifiedBadge}>
                  <MaterialCommunityIcons name="check-decagram" size={14} color={colors.onPrimaryContainer} />
                </View>
              )}
            </View>

            <View style={styles.onlineBadge}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>En ligne</Text>
            </View>
          </View>

          <View style={styles.nameRow}>
            <Text style={styles.name}>{displayName}</Text>
            <View style={styles.proBadge}>
              <Text style={styles.proText}>PRO</Text>
            </View>
          </View>
          <Text style={styles.username}>@{creator.username}</Text>
          {creator.description && <Text style={styles.description}>{creator.description}</Text>}
        </View>
      </View>

      {/* Métriques */}
      <View style={styles.metricsContainer}>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{contents.length}</Text>
          <Text style={styles.metricLabel}>VIDÉOS</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={[styles.metricValue, { color: colors.success }]}>0</Text>
          <Text style={styles.metricLabel}>ABONNÉS</Text>
        </View>
        <View style={styles.metricCard}>
          <View style={styles.ratingRow}>
            <Text style={[styles.metricValue, { color: colors.pending }]}>5.0</Text>
            <MaterialCommunityIcons name="star" size={16} color={colors.pending} />
          </View>
          <Text style={styles.metricLabel}>AVIS</Text>
        </View>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
        <Pressable
          style={[styles.tab, activeTab === 'offers' && styles.tabActive]}
          onPress={() => setActiveTab('offers')}
        >
          <MaterialCommunityIcons 
            name="star-circle" 
            size={16} 
            color={activeTab === 'offers' ? colors.onPrimaryContainer : colors.textMuted} 
          />
          <Text style={[styles.tabText, activeTab === 'offers' && styles.tabTextActive]}>
            Offres d'abonnement
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, activeTab === 'contents' && styles.tabActive]}
          onPress={() => setActiveTab('contents')}
        >
          <Text style={[styles.tabText, activeTab === 'contents' && styles.tabTextActive]}>
            Contenus ({contents.length})
          </Text>
        </Pressable>
      </ScrollView>

      {/* Contenu onglet Offres */}
      {activeTab === 'offers' && (
        <View style={styles.tabContent}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.sectionIndicator} />
              <Text style={styles.sectionTitle}>Formules VIP & Accompagnement</Text>
            </View>
            <View style={styles.noCommitmentBadge}>
              <Text style={styles.noCommitmentText}>Sans engagement</Text>
            </View>
          </View>

          {offers.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Aucune offre active pour le moment.</Text>
            </View>
          ) : (
            offers.map((offer, index) => (
              <View key={offer.id} style={[styles.offerCard, index === 0 && styles.offerCardRecommended]}>
                {index === 0 && <View style={styles.glowAccent} />}
                
                <View style={styles.offerHeader}>
                  <View style={styles.offerTitleRow}>
                    <MaterialCommunityIcons name="diamond" size={20} color={colors.primary} />
                    <Text style={styles.offerName}>{offer.name}</Text>
                  </View>
                  {index === 0 && (
                    <View style={styles.recommendedBadge}>
                      <Text style={styles.recommendedText}>Recommandé</Text>
                    </View>
                  )}
                </View>

                {offer.description && <Text style={styles.offerDescription}>{offer.description}</Text>}

                <View style={styles.offerPriceRow}>
                  <Text style={styles.offerPrice}>{formatCurrency(offer.price_xaf)}</Text>
                  <Text style={styles.offerDuration}>/ {offer.duration_days} jours</Text>
                </View>

                <Button
                  label="S'abonner maintenant"
                  onPress={() => router.push(`/checkout/${offer.id}` as Href)}
                  variant="primary"
                />
              </View>
            ))
          )}
        </View>
      )}

      {/* Contenu onglet Contenus */}
      {activeTab === 'contents' && (
        <View style={styles.tabContent}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.sectionIndicator} />
              <Text style={styles.sectionTitle}>Contenus publiés</Text>
            </View>
          </View>

          {contents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Aucun contenu publié.</Text>
            </View>
          ) : (
            contents.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                onPress={() => router.push(`/content/${item.id}` as Href)}
              />
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: colors.bg,
  },
  content: { 
    paddingBottom: 100,
  },
  centered: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: colors.bg,
  },
  bannerContainer: {
    position: 'relative',
  },
  banner: {
    width: '100%',
    height: 176,
  },
  bannerImage: {
    resizeMode: 'cover',
  },
  bannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: `${colors.bg}99`, // gradient simulation
  },
  topActions: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${colors.card}CC`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityOverlay: {
    paddingHorizontal: spacing.gutterMobile,
    marginTop: -56,
    gap: spacing.sm,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: `${colors.successContainer}1A`,
    marginBottom: 4,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  onlineText: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    lineHeight: 16,
    color: colors.success,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  name: {
    fontFamily: fonts.title,
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.26,
    color: colors.text,
  },
  proBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: `${colors.primary}26`,
  },
  proText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.4,
    color: colors.primary,
  },
  username: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    lineHeight: 16,
    color: colors.primary,
  },
  description: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    marginTop: 4,
  },
  metricsContainer: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: colors.well,
    padding: spacing.sm,
    borderRadius: radius.DEFAULT,
    marginHorizontal: spacing.gutterMobile,
    marginTop: spacing.lg,
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: `${colors.card}99`,
  },
  metricValue: {
    fontFamily: fonts.uiSemi,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.48,
    color: colors.text,
  },
  metricLabel: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.4,
    color: colors.textMuted,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  tabsRow: {
    gap: spacing.xs,
    paddingHorizontal: spacing.gutterMobile,
    paddingVertical: spacing.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  tabActive: {
    backgroundColor: colors.primaryContainer,
  },
  tabText: {
    fontFamily: fonts.uiMedium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  tabTextActive: {
    fontFamily: fonts.uiSemi,
    color: colors.onPrimaryContainer,
  },
  tabContent: {
    paddingHorizontal: spacing.gutterMobile,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionIndicator: {
    width: 6,
    height: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryContainer,
  },
  sectionTitle: {
    fontFamily: fonts.title,
    fontSize: 18,
    lineHeight: 24,
    color: colors.text,
  },
  noCommitmentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: `${colors.success}1A`,
  },
  noCommitmentText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.4,
    color: colors.success,
  },
  emptyCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  offerCard: {
    position: 'relative',
    padding: spacing.lg,
    borderRadius: radius.DEFAULT,
    backgroundColor: colors.card,
    gap: spacing.md,
    overflow: 'hidden',
  },
  offerCardRecommended: {
    backgroundColor: colors.cardHigh,
  },
  glowAccent: {
    position: 'absolute',
    top: -32,
    right: -32,
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: `${colors.primaryContainer}33`,
  },
  offerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  offerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  offerName: {
    fontFamily: fonts.title,
    fontSize: 18,
    lineHeight: 24,
    color: colors.text,
  },
  recommendedBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryContainer,
  },
  recommendedText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.4,
    color: colors.onPrimaryContainer,
  },
  offerDescription: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  offerPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  offerPrice: {
    fontFamily: fonts.uiSemi,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.56,
    color: colors.primary,
  },
  offerDuration: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
});
