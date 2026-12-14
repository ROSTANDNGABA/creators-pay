import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import React, { useCallback } from 'react';
import { FlatList, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { ContentCard } from '@/components/ContentCard';
import { AppHeader, Chip, EmptyState, Screen, Skeleton } from '@/components/ui';
import { getCategories, searchContents } from '@/services/contentService';
import { getApprovedCreators } from '@/services/creatorService';
import { colors, spacing, typography } from '@/theme';
import type { Content } from '@/types/database';

export default function HomeScreen() {
  const router = useRouter();
  const cats = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const creators = useQuery({ queryKey: ['creators'], queryFn: () => getApprovedCreators() });
  const recos = useQuery({ queryKey: ['recommendations'], queryFn: () => searchContents({}) });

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
        contentContainerStyle={{ gap: spacing.lg, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={5}
        ListHeaderComponent={
          <View style={{ gap: spacing.lg }}>
            <AppHeader
              onBellPress={() => router.push('/notifications' as Href)}
              onAvatarPress={() => router.push('/profil' as Href)}
            />
            <View style={{ gap: 4 }}>
              <Text accessibilityRole="header" style={typography.headlineLg}>
                Pour vous
              </Text>
              <Text style={typography.bodyMd}>
                Explorez les masterclasses et flux exclusifs
              </Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {cats.data?.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  onPress={() => router.push({ pathname: '/(tabs)/search', params: { category: c.id } } as never)}
                />
              ))}
            </ScrollView>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={typography.titleLg}>Créateurs à découvrir</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(tabs)/search' as Href)}
              >
                <Text style={[typography.labelLg, { color: colors.primaryText }]}>Tout voir</Text>
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              {creators.isLoading ? <Skeleton height={72} width={72} radius={36} /> : null}
              {creators.data?.map((c) => (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Créateur ${c.username}`}
                  onPress={() => router.push(`/creator/${c.id}` as Href)}
                  style={{ alignItems: 'center', gap: 6, width: 84, minHeight: 44 }}
                >
                  <View
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 36,
                      borderWidth: 2,
                      borderColor: colors.primary,
                      overflow: 'hidden',
                      backgroundColor: colors.card,
                    }}
                  >
                    {c.profiles?.avatar_url ? (
                      <Image
                        source={{ uri: c.profiles.avatar_url }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : null}
                  </View>
                  <Text style={[typography.labelMd, { color: colors.text }]} numberOfLines={1}>
                    @{c.username}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={typography.titleLg}>Contenus populaires</Text>
            {recos.isLoading ? <Skeleton height={230} radius={24} /> : null}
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
