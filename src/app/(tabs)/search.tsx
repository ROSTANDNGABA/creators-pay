import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ContentCard } from '@/components/ContentCard';
import { Chip, EmptyState, Input, Screen, Skeleton } from '@/components/ui';
import { useDebounce } from '@/hooks/useDebounce';
import { getCategories, searchContents } from '@/services/contentService';
import type { ContentAccess } from '@/types/database';

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<string | null>(params.category ?? null);
  const [access, setAccess] = useState<ContentAccess | null>(null);
  const q = useDebounce(text, 350);

  const cats = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const res = useQuery({ queryKey: ['search', q, category, access], queryFn: () => searchContents({ query: q, categoryId: category, access }) });

  return (
    <Screen>
      <Input placeholder="Rechercher un contenu ou un créateur" value={text} onChangeText={setText} autoCorrect={false} returnKeyType="search" testID="search-input" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="Tout" selected={!access} onPress={() => setAccess(null)} />
        <Chip label="Gratuit" selected={access === 'free'} onPress={() => setAccess('free')} />
        <Chip label="Abonnement" selected={access === 'paid'} onPress={() => setAccess('paid')} />
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="Toutes catégories" selected={!category} onPress={() => setCategory(null)} />
        {cats.data?.map((c) => <Chip key={c.id} label={c.name} selected={category === c.id} onPress={() => setCategory(c.id)} />)}
      </ScrollView>
      {res.isLoading ? <View style={{ gap: 12 }}><Skeleton height={230} radius={24} /></View> : null}
      {res.error ? <EmptyState title="Recherche indisponible" actionLabel="Réessayer" onAction={() => void res.refetch()} /> : null}
      {res.data?.length === 0 ? <EmptyState title="Aucun résultat" message="Essayez d’autres mots ou retirez un filtre." /> : null}
      {res.data?.map((item) => <ContentCard key={item.id} item={item} onPress={() => router.push(`/content/${item.id}` as never)} />)}
    </Screen>
  );
}
