import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { getCreatorContents } from '../../services/contentService';
import { getMyCreatorProfile } from '../../services/creatorService';
import {
  createCreatorOffer,
  getCreatorOffers,
  updateOfferStatus,
} from '../../services/offerService';
import type { Content, Offer } from '../../types/database';
import { formatXaf } from '../../utils/format';
import { colors, withAlpha } from '@/theme';

export default function CreatorOffersScreen() {
  const { user } = useAuth();

  const [creatorId, setCreatorId] = useState<string | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [selectedContentIds, setSelectedContentIds] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priceXaf, setPriceXaf] = useState('2500');
  const [durationDays, setDurationDays] = useState('30');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const creator = await getMyCreatorProfile(user.id);
      if (creator) {
        setCreatorId(creator.id);
        const [offs, cnts] = await Promise.all([
          getCreatorOffers(creator.id),
          getCreatorContents(creator.id),
        ]);
        setOffers(offs);
        setContents(cnts);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  function toggleContent(id: string) {
    setSelectedContentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleCreateOffer() {
    if (!creatorId) return;
    setErrorMsg('');

    const parsedPrice = Number(priceXaf);
    const parsedDays = Number(durationDays);
    if (!name.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg('Saisis un nom et un prix valide (> 0 XAF).');
      return;
    }
    if (!Number.isFinite(parsedDays) || parsedDays <= 0) {
      setErrorMsg('La durée doit être supérieure à 0 jour.');
      return;
    }

    try {
      setSaving(true);
      const offer = await createCreatorOffer(creatorId, {
        name,
        description,
        priceXaf: parsedPrice,
        durationDays: parsedDays,
        contentIds: selectedContentIds,
        activateNow: true,
      });
      setOffers((prev) => [...prev, offer]);
      setName('');
      setDescription('');
      setSelectedContentIds([]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Impossible de créer l'offre."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive(offer: Offer) {
    const next = offer.status === 'active' ? 'archived' : 'active';
    const updated = await updateOfferStatus(offer.id, next);
    setOffers((prev) => prev.map((o) => (o.id === offer.id ? updated : o)));
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Créer une offre d’abonnement</Text>

        <Text style={styles.label}>Nom de l’offre</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ex: Pass Mensuel VIP"
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Prix (XAF)</Text>
            <TextInput
              style={styles.input}
              value={priceXaf}
              onChangeText={setPriceXaf}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>Durée (jours)</Text>
            <TextInput
              style={styles.input}
              value={durationDays}
              onChangeText={setDurationDays}
              keyboardType="numeric"
            />
          </View>
        </View>

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={styles.input}
          value={description}
          onChangeText={setDescription}
          placeholder="Avantages inclus..."
        />

        {contents.length > 0 && (
          <>
            <Text style={styles.label}>Contenus inclus</Text>
            <View style={styles.chipsWrap}>
              {contents.map((c) => {
                const selected = selectedContentIds.includes(c.id);
                return (
                  <Pressable
                    key={c.id}
                    style={[styles.chip, selected && styles.chipActive]}
                    onPress={() => toggleContent(c.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextActive,
                      ]}
                    >
                      {c.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {errorMsg !== '' && <Text style={styles.errorText}>{errorMsg}</Text>}

        <Pressable
          style={[styles.button, saving && styles.disabled]}
          onPress={handleCreateOffer}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.buttonText}>Publier l’offre</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Mes offres ({offers.length})</Text>
      {offers.map((offer) => (
        <View key={offer.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.offerName}>{offer.name}</Text>
            <Text style={styles.offerPrice}>{formatXaf(offer.price_xaf)}</Text>
          </View>
          <Text style={styles.meta}>
            Durée : {offer.duration_days} jours · Statut : {offer.status}
          </Text>
          <Pressable
            style={styles.toggleBtn}
            onPress={() => toggleArchive(offer)}
          >
            <Text style={styles.toggleBtnText}>
              {offer.status === 'active' ? 'Archiver' : 'Activer'}
            </Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 14, paddingBottom: 40 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.text,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: {
    backgroundColor: colors.well,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 12, color: colors.text, fontWeight: '600' },
  chipTextActive: { color: colors.text },
  errorText: { color: colors.failure, fontSize: 14, marginBottom: 10 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  offerName: { fontSize: 16, fontWeight: '700', color: colors.text },
  offerPrice: { fontSize: 16, fontWeight: '800', color: colors.primary },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  toggleBtn: {
    alignSelf: 'flex-start',
    marginTop: 10,
    backgroundColor: withAlpha(colors.primary, 0.12),
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toggleBtnText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
});
