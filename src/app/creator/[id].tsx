import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getPublishedContents } from '../../services/contentService';
import { getCreatorById } from '../../services/creatorService';
import { getCreatorOffers } from '../../services/offerService';
import type { Content, Creator, Offer } from '../../types/database';
import { formatXaf } from '../../utils/format';
import { colors, withAlpha } from '@/theme';

export default function CreatorPublicScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [creator, setCreator] = useState<Creator | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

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
        <Text style={styles.empty}>Créateur introuvable.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={38} color={colors.primary} />
        </View>
        <Text style={styles.name}>
          {creator.profiles?.display_name || `@${creator.username}`}
        </Text>
        <Text style={styles.username}>@{creator.username}</Text>
        {creator.description && (
          <Text style={styles.description}>{creator.description}</Text>
        )}
      </View>

      <Text style={styles.sectionTitle}>Offres d’abonnement</Text>
      {offers.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.empty}>Aucune offre active pour le moment.</Text>
        </View>
      ) : (
        offers.map((offer) => (
          <View key={offer.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.offerName}>{offer.name}</Text>
              <Text style={styles.offerPrice}>{formatXaf(offer.price_xaf)}</Text>
            </View>
            <Text style={styles.offerDuration}>
              Accès pendant {offer.duration_days} jours
            </Text>
            {offer.description && (
              <Text style={styles.offerDesc}>{offer.description}</Text>
            )}
            <Pressable
              style={styles.subscribeBtn}
              onPress={() => router.push(`/checkout/${offer.id}` as Href)}
            >
              <Text style={styles.subscribeBtnText}>S’abonner</Text>
            </Pressable>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Contenus publiés ({contents.length})</Text>
      {contents.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.empty}>Aucun contenu publié.</Text>
        </View>
      ) : (
        contents.map((item) => (
          <Pressable
            key={item.id}
            style={styles.card}
            onPress={() => router.push(`/content/${item.id}` as Href)}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.contentTitle}>{item.title}</Text>
              <Text
                style={[
                  styles.accessTag,
                  item.access_type === 'paid' ? styles.paid : styles.free,
                ]}
              >
                {item.access_type === 'paid' ? 'Abonnés' : 'Gratuit'}
              </Text>
            </View>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: withAlpha(colors.primary, 0.12),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  username: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  description: {
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  empty: { color: colors.textMuted, fontSize: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  offerName: { fontSize: 16, fontWeight: '700', color: colors.text },
  offerPrice: { fontSize: 16, fontWeight: '800', color: colors.primary },
  offerDuration: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  offerDesc: { fontSize: 14, color: colors.text, marginTop: 8 },
  subscribeBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  subscribeBtnText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  contentTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  accessTag: { fontSize: 12, fontWeight: '700' },
  paid: { color: colors.pending },
  free: { color: colors.success },
});
