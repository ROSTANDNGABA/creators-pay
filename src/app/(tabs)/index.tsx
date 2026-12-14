import { ContentCard } from '@/components/ContentCard';
import { AppHeader, Chip, EmptyState, Screen, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useIsVip } from '@/hooks/useIsVip';
import { getCategories, searchContents } from '@/services/contentService';
import { getApprovedCreators } from '@/services/creatorService';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Content } from '@/types/database';
import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import React, { useCallback } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

/**
 * Écran Accueil Obsidian Kinetic :
 * - Salutation personnalisée + badge VIP
 * - Filtres pills horizontaux (catégories)
 * - Créateurs à découvrir (avatars circulaires avec bordure violet)
 * - Contenus populaires (ContentCard horizontal)
 */
export default function HomeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const isVip = useIsVip(session?.user.id);
  const cats = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const creators = useQuery({ queryKey: ['creators'], queryFn: () => getApprovedCreators() });
  const recos = useQuery({ queryKey: ['recommendations'], queryFn: () => searchContents({}) });

  const displayName = session?.user.user_metadata?.display_name ?? session?.user.email?.split('@')[0] ?? 'Membre';

  const renderItem = useCallback(
    ({ item }: { item: Content }) => (
      <ContentCard item={item} onPress={() => router.push(`/content/${item.id}` as Href)} />
    ),
    [router]
  );

  return (
    <Screen scroll={false}>
      <FlatList
        data={recos.data ?? []}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.flatListContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={5}
        ListHeaderComponent={
          <View style={styles.header}>
            <AppHeader
              onBellPress={() => router.push('/notifications' as Href)}
              onAvatarPress={() => router.push('/profil' as Href)}
            />

            {/* Salutation + Badge VIP */}
            <View style={styles.greetingRow}>
              <View style={styles.greetingText}>
                <Text accessibilityRole="header" style={styles.greetingTitle}>
                  Ravi de vous revoir, {displayName} 👋
                </Text>
                <Text style={styles.greetingSubtitle}>
                  Explorez les masterclasses et flux exclusifs
                </Text>
              </View>
              {isVip && (
                <View style={styles.vipBadge}>
                  <View style={styles.vipDot} />
                  <Text style={styles.vipText}>Membre VIP</Text>
                </View>
              )}
            </View>

            {/* Filtres catégories (pills horizontales) */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
              {cats.data?.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  onPress={() => router.push({ pathname: '/(tabs)/search', params: { category: c.id } } as never)}
                />
              ))}
            </ScrollView>

            {/* Section Créateurs à découvrir */}
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <View style={styles.sectionIndicator} />
                <Text style={styles.sectionTitle}>Créateurs à découvrir</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(tabs)/search' as Href)}
              >
                <Text style={styles.sectionLink}>Tout voir</Text>
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.creatorsRow}>
              {creators.isLoading ? <Skeleton height={72} width={72} radius={36} /> : null}
              {creators.data?.map((c) => (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Créateur ${c.username}`}
                  onPress={() => router.push(`/creator/${c.id}` as Href)}
                  style={styles.creatorItem}
                >
                  <View style={styles.creatorAvatar}>
                    {c.profiles?.avatar_url ? (
                      <Image
                        source={{ uri: c.profiles.avatar_url }}
                        style={styles.avatarImage}
                        resizeMode="cover"
                      />
                    ) : null}
                  </View>
                  <Text style={styles.creatorName} numberOfLines={1}>
                    @{c.username}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Section Contenus populaires */}
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <View style={styles.sectionIndicator} />
                <Text style={styles.sectionTitle}>Contenus populaires</Text>
              </View>
            </View>

            {recos.isLoading ? <Skeleton height={96} radius={radius.lg} /> : null}
            {recos.error ? (
              <EmptyState
                title="Chargement impossible"
                actionLabel="Réessayer"
                onAction={() => void recos.refetch()}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          !recos.isLoading && !recos.error ? (
            <EmptyState
              title="Aucun contenu pour le moment"
              message="Revenez bientôt, les créateurs publient régulièrement."
            />
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flatListContent: { 
    gap: spacing.lg, 
    paddingBottom: 110, // espace pour tab bar flottante
  },
  header: { 
    gap: spacing.lg,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  greetingText: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  greetingTitle: {
    fontFamily: fonts.title,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.22, // -0.01em
    color: colors.text,
  },
  greetingSubtitle: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textMuted,
  },
  vipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: `${colors.successContainer}26`, // 15% opacité
    flexShrink: 0,
  },
  vipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  vipText: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.4,
    color: colors.success,
  },
  pillsRow: { 
    gap: 8,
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
  sectionLink: {
    fontFamily: fonts.uiSemi,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.4,
    color: colors.primary,
  },
  creatorsRow: { 
    gap: 14,
  },
  creatorItem: {
    alignItems: 'center',
    gap: 6,
    width: 84,
    minHeight: 44,
  },
  creatorAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: colors.primary,
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  creatorName: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    lineHeight: 16,
    color: colors.text,
  },
});
