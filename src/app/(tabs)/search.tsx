import { ContentCard } from '@/components/ContentCard';
import { EmptyState, Screen, Skeleton } from '@/components/ui';
import { useDebounce } from '@/hooks/useDebounce';
import { getCategories, searchContents } from '@/services/contentService';
import { colors, fonts, radius, spacing } from '@/theme';
import type { ContentAccess } from '@/types/database';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

/**
 * Écran Explorer Obsidian Kinetic :
 * - Barre recherche proéminente (pill, icône search + micro)
 * - Filtres chips avec icônes Material
 * - Bouton filtres avancés (tune icon + pastille)
 */
export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<string | null>(params.category ?? null);
  const [access, setAccess] = useState<ContentAccess | null>(null);
  const q = useDebounce(text, 350);

  const cats = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const res = useQuery({ 
    queryKey: ['search', q, category, access], 
    queryFn: () => searchContents({ query: q, categoryId: category, access }) 
  });

  return (
    <Screen>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Explorer</Text>
          <Text style={styles.subtitle}>Découvrez les créateurs d'élite et masterclasses phares</Text>
        </View>
        <Pressable 
          style={styles.filterButton}
          accessibilityRole="button"
          accessibilityLabel="Filtres avancés"
        >
          <MaterialCommunityIcons name="tune" size={20} color={colors.primary} />
          <View style={styles.filterDot} />
        </Pressable>
      </View>

      {/* Barre de recherche */}
      <View style={styles.searchContainer}>
        <MaterialCommunityIcons 
          name="magnify" 
          size={20} 
          color={colors.textMuted} 
          style={styles.searchIcon} 
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un créateur, sujet, mot-clé..."
          placeholderTextColor={colors.outline}
          value={text}
          onChangeText={setText}
          autoCorrect={false}
          returnKeyType="search"
          testID="search-input"
        />
        {text.length > 0 && (
          <Pressable 
            onPress={() => setText('')}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel="Effacer"
          >
            <MaterialCommunityIcons name="close" size={16} color={colors.textMuted} />
          </Pressable>
        )}
        <Pressable 
          style={styles.micButton}
          accessibilityRole="button"
          accessibilityLabel="Recherche vocale"
        >
          <MaterialCommunityIcons name="microphone" size={19} color={colors.primary} />
        </Pressable>
      </View>

      {/* Filtres accès (Gratuit/Abonnement) */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        contentContainerStyle={styles.chipsRow}
      >
        <Pressable 
          style={[styles.chip, !access && styles.chipActive]}
          onPress={() => setAccess(null)}
        >
          <MaterialCommunityIcons 
            name="auto-fix" 
            size={16} 
            color={!access ? colors.onPrimaryContainer : colors.textMuted} 
          />
          <Text style={[styles.chipText, !access && styles.chipTextActive]}>Tous</Text>
        </Pressable>
        <Pressable 
          style={[styles.chip, access === 'free' && styles.chipActive]}
          onPress={() => setAccess('free')}
        >
          <MaterialCommunityIcons 
            name="check-circle" 
            size={16} 
            color={access === 'free' ? colors.onPrimaryContainer : colors.textMuted} 
          />
          <Text style={[styles.chipText, access === 'free' && styles.chipTextActive]}>Gratuit</Text>
        </Pressable>
        <Pressable 
          style={[styles.chip, access === 'paid' && styles.chipActive]}
          onPress={() => setAccess('paid')}
        >
          <MaterialCommunityIcons 
            name="lock" 
            size={16} 
            color={access === 'paid' ? colors.onPrimaryContainer : colors.textMuted} 
          />
          <Text style={[styles.chipText, access === 'paid' && styles.chipTextActive]}>Abonnement</Text>
        </Pressable>
      </ScrollView>

      {/* Filtres catégories */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        contentContainerStyle={styles.chipsRow}
      >
        <Pressable 
          style={[styles.chip, !category && styles.chipActive]}
          onPress={() => setCategory(null)}
        >
          <MaterialCommunityIcons 
            name="apps" 
            size={16} 
            color={!category ? colors.onPrimaryContainer : colors.textMuted} 
          />
          <Text style={[styles.chipText, !category && styles.chipTextActive]}>Toutes catégories</Text>
        </Pressable>
        {cats.data?.map((c) => (
          <Pressable 
            key={c.id}
            style={[styles.chip, category === c.id && styles.chipActive]}
            onPress={() => setCategory(c.id)}
          >
            <Text style={[styles.chipText, category === c.id && styles.chipTextActive]}>{c.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Section Résultats */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <View style={styles.sectionIndicator} />
          <Text style={styles.sectionTitle}>
            {q ? `Résultats pour "${q}"` : 'Contenus populaires'}
          </Text>
        </View>
      </View>

      {/* Liste résultats */}
      {res.isLoading ? (
        <View style={{ gap: spacing.md }}>
          <Skeleton height={96} radius={radius.lg} />
          <Skeleton height={96} radius={radius.lg} />
        </View>
      ) : null}
      
      {res.error ? (
        <EmptyState 
          title="Recherche indisponible" 
          actionLabel="Réessayer" 
          onAction={() => void res.refetch()} 
        />
      ) : null}
      
      {res.data?.length === 0 ? (
        <EmptyState 
          title="Aucun résultat" 
          message="Essayez d'autres mots ou retirez un filtre." 
        />
      ) : null}
      
      {res.data?.map((item) => (
        <ContentCard 
          key={item.id} 
          item={item} 
          onPress={() => router.push(`/content/${item.id}` as never)} 
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fonts.title,
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.26, // -0.01em
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textMuted,
  },
  filterButton: {
    position: 'relative',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  filterDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primaryContainer,
  },
  searchContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: colors.well,
    borderRadius: radius.pill,
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    paddingLeft: 44,
    paddingRight: 80,
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  clearButton: {
    position: 'absolute',
    right: 44,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.cardHighest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButton: {
    position: 'absolute',
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    flexShrink: 0,
  },
  chipActive: {
    backgroundColor: colors.primaryContainer,
  },
  chipText: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.24, // 0.02em
    color: colors.textMuted,
  },
  chipTextActive: {
    fontFamily: fonts.uiSemi,
    color: colors.onPrimaryContainer,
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
});
