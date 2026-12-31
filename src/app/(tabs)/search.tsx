import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ContentCard } from '@/components/ContentCard';
import { Icon } from '@/components/ui';
import { lightTab, TabAvatar, TabButton, TabChip, TabEmpty, TabHeader, TabIconButton, TabPage, TabSection, TabSkeleton, TabField } from '@/components/ui/LightUI';
import { useAuth } from '@/context/AuthContext';
import { useCategories, useSearchContents } from '@/features/useContents';
import { useMyProfile } from '@/features/useCreators';
import { useDebounce } from '@/hooks/useDebounce';
import type { ContentAccess } from '@/types/database';

export default function SearchScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const account = useMyProfile(user?.id);
  const params = useLocalSearchParams<{ category?: string }>();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<string | null>(params.category ?? null);
  const [access, setAccess] = useState<ContentAccess | null>(null);
  const query = useDebounce(text, 350);
  const categories = useCategories();
  const results = useSearchContents({ query, categoryId: category, access });
  const hasFilters = text.length > 0 || category !== null || access !== null;

  function resetFilters() {
    setText('');
    setCategory(null);
    setAccess(null);
  }

  return (
    <TabPage>
      <TabHeader
        title="Explorer"
        subtitle="Trouvez votre prochain créateur préféré."
        right={
          <>
            <TabIconButton name="notifications" label="Notifications" onPress={() => router.push('/notifications' as never)} />
            <Pressable onPress={() => router.push('/(tabs)/profile' as never)} accessibilityRole="button" accessibilityLabel="Mon profil">
              <TabAvatar uri={account.data?.profile?.avatar_url ?? user?.user_metadata?.avatar_url} initials={user?.email?.slice(0, 2)} />
            </Pressable>
          </>
        }
      />

      <View style={styles.searchRow}>
        <TabField containerStyle={text ? styles.searchHasClear : undefined} value={text} onChangeText={setText} placeholder="Créateur, vidéo, catégorie…" icon="search" autoCapitalize="none" returnKeyType="search" />
        {text ? <Pressable onPress={() => setText('')} accessibilityRole="button" accessibilityLabel="Effacer la recherche" style={styles.clearButton}><Icon name="close" size={18} color={lightTab.ink} /></Pressable> : null}
      </View>

      <View style={styles.filterGroup}>
        <Text style={styles.filterLabel}>Type de contenu</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <TabChip label="Tout" active={access === null} onPress={() => setAccess(null)} />
          <TabChip label="Gratuit" icon="check_circle" active={access === 'free'} onPress={() => setAccess('free')} />
          <TabChip label="Abonnement" icon="lock" active={access === 'paid'} onPress={() => setAccess('paid')} />
        </ScrollView>
      </View>
      <View style={styles.filterGroup}>
        <Text style={styles.filterLabel}>Catégories</Text>
        {categories.isLoading ? <TabSkeleton height={40} /> : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <TabChip label="Toutes" active={category === null} onPress={() => setCategory(null)} />
            {categories.data?.map((item) => <TabChip key={item.id} label={item.name} active={category === item.id} onPress={() => setCategory(item.id)} />)}
          </ScrollView>
        )}
      </View>

      <View style={styles.resultsSection}>
        <TabSection title={query ? `Résultats pour « ${query} »` : 'Les contenus du moment'} />
        {results.isLoading ? (
          <View style={styles.resultList}><TabSkeleton height={104} /><TabSkeleton height={104} /><TabSkeleton height={104} /></View>
        ) : results.error ? (
          <TabEmpty icon="refresh" title="Recherche indisponible" message="Vérifiez votre connexion puis réessayez." action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void results.refetch()} />} />
        ) : results.data?.length ? (
          <View style={styles.resultList}>{results.data.map((item) => <ContentCard key={item.id} item={item} onPress={() => router.push(`/content/${item.id}` as never)} />)}</View>
        ) : (
          <TabEmpty icon="search" title="Aucun résultat" message="Essayez d’autres mots ou retirez un filtre." action={hasFilters ? <TabButton label="Réinitialiser les filtres" variant="secondary" onPress={resetFilters} /> : undefined} />
        )}
      </View>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  searchRow: { position: 'relative', justifyContent: 'center' },
  searchHasClear: { paddingRight: 48 },
  clearButton: { position: 'absolute', right: 8, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  filterGroup: { gap: 10 },
  filterLabel: { fontSize: 13, lineHeight: 18, fontFamily: 'Inter_600SemiBold', color: lightTab.muted, paddingLeft: 2 },
  chips: { gap: 8, paddingRight: 20 },
  resultsSection: { gap: 14 },
  resultList: { gap: 12 },
});
