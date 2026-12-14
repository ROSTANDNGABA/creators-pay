import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import {
  deleteCreatorContent,
  getCreatorContents,
  updateContentStatus,
} from '../../services/contentService';
import { getMyCreatorProfile } from '../../services/creatorService';
import type { Content } from '../../types/database';
import { formatDateFr } from '../../utils/format';
import { colors, withAlpha } from '@/theme';

export default function CreatorContentsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const creator = await getMyCreatorProfile(user.id);
      if (creator) {
        setContents(await getCreatorContents(creator.id));
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function togglePublish(item: Content) {
    const nextStatus = item.status === 'published' ? 'archived' : 'published';
    const updated = await updateContentStatus(item.id, nextStatus);
    setContents((prev) => prev.map((c) => (c.id === item.id ? { ...c, ...updated } : c)));
  }

  async function handleDelete(item: Content) {
    await deleteCreatorContent(item.id);
    setContents((prev) => prev.filter((c) => c.id !== item.id));
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={contents}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Pressable
            style={styles.addButton}
            onPress={() => router.push('/(creator)/new-content' as Href)}
          >
            <Ionicons name="add" size={20} color={colors.text} />
            <Text style={styles.addButtonText}>Ajouter un contenu</Text>
          </Pressable>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>Aucun contenu publié pour le moment.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{item.title}</Text>
              <View
                style={[
                  styles.badge,
                  item.access_type === 'paid' ? styles.paidBadge : styles.freeBadge,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    item.access_type === 'paid' ? styles.paidText : styles.freeText,
                  ]}
                >
                  {item.access_type === 'paid' ? 'Payant' : 'Gratuit'}
                </Text>
              </View>
            </View>
            <Text style={styles.meta}>
              Statut : {item.status} · {formatDateFr(item.created_at)}
            </Text>
            <View style={styles.actions}>
              <Pressable
                style={styles.actionBtn}
                onPress={() => togglePublish(item)}
              >
                <Text style={styles.actionText}>
                  {item.status === 'published' ? 'Dépublier' : 'Publier'}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={() => handleDelete(item)}
              >
                <Text style={styles.deleteText}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 20, gap: 12 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  addButtonText: { color: colors.text, fontWeight: '700', fontSize: 15 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  paidBadge: { backgroundColor: withAlpha(colors.pending, 0.12) },
  freeBadge: { backgroundColor: withAlpha(colors.success, 0.12) },
  badgeText: { fontSize: 12, fontWeight: '700' },
  paidText: { color: colors.pending },
  freeText: { color: colors.success },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: withAlpha(colors.primary, 0.12),
  },
  actionText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  deleteBtn: { backgroundColor: withAlpha(colors.failure, 0.12) },
  deleteText: { color: colors.failure, fontWeight: '700', fontSize: 13 },
});
