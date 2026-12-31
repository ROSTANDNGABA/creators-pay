import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useToast } from '@/components/ui';
import { lightTab, TabBadge, TabButton, TabChip, TabEmpty, TabField, TabHeader, TabIconButton, TabPage, TabPanel, TabSection, TabSkeleton } from '@/components/ui/LightUI';
import { useCreatorContents } from '@/features/useContents';
import { formatXaf } from '@/lib/format';
import { createCreatorOffer, getCreatorOffers, updateOfferStatus } from '@/services/offerService';
import { useSessionStore } from '@/store/session';
import type { Offer, OfferStatus } from '@/types/database';
import { type } from '@/theme';

function offerBadge(status: OfferStatus): { label: string; tone: 'success' | 'neutral' | 'warning' } {
  if (status === 'active') return { label: 'Active', tone: 'success' };
  if (status === 'archived') return { label: 'Archivée', tone: 'neutral' };
  return { label: 'Brouillon', tone: 'warning' };
}

export default function CreatorOffersScreen() {
  const router = useRouter();
  const { contentId } = useLocalSearchParams<{ contentId?: string }>();
  const toast = useToast();
  const queryClient = useQueryClient();
  const creatorId = useSessionStore((state) => state.creator?.id);
  const offersQuery = useQuery({ queryKey: ['creator-offers-all', creatorId ?? ''], queryFn: () => getCreatorOffers(creatorId as string), enabled: !!creatorId });
  const contents = useCreatorContents(creatorId);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priceXaf, setPriceXaf] = useState('2500');
  const [durationDays, setDurationDays] = useState('30');
  const [selectedContentIds, setSelectedContentIds] = useState<string[]>(() => contentId ? [contentId] : []);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [formKey, setFormKey] = useState(0);
  const offers = offersQuery.data ?? [];

  function toggleContent(id: string) {
    setSelectedContentIds((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
  }

  async function handleCreateOffer() {
    if (!creatorId || saving) return;
    setErrorMsg('');
    const parsedPrice = Number(priceXaf);
    const parsedDays = Number(durationDays);
    if (!name.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 100) return setErrorMsg('Saisis un nom et un prix d’au moins 100 FCFA.');
    if (!Number.isFinite(parsedDays) || parsedDays <= 0) return setErrorMsg('La durée doit être supérieure à 0 jour.');
    try {
      setSaving(true);
      await createCreatorOffer(creatorId, { name, description, priceXaf: parsedPrice, durationDays: parsedDays, contentIds: selectedContentIds, activateNow: true });
      await queryClient.invalidateQueries({ queryKey: ['creator-offers-all'] });
      toast.show('Offre créée et activée.');
      setName('');
      setDescription('');
      setSelectedContentIds([]);
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Impossible de créer l'offre.", 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive(offer: Offer) {
    const next = offer.status === 'active' ? 'archived' : 'active';
    try {
      await updateOfferStatus(offer.id, next);
      await queryClient.invalidateQueries({ queryKey: ['creator-offers-all'] });
    } catch {
      toast.show(next === 'archived' ? 'Archivage impossible. Réessaie.' : 'Activation impossible. Réessaie.', 'danger');
    }
  }

  return (
    <TabPage>
      <TabHeader title="Mes offres" subtitle="Choisis comment ta communauté accède à tes contenus." back={() => router.back()} right={<TabIconButton name="add" label="Nouvelle offre" onPress={() => setFormKey((key) => key + 1)} />} />
      <TabPanel style={styles.form}>
        <Text style={styles.sectionTitle}>Créer une offre</Text>
        {contentId ? <Text style={styles.hint}>La vidéo que tu viens d’enregistrer est déjà sélectionnée. Choisis le prix et la durée de l’abonnement.</Text> : null}
        <View style={styles.fieldGroup}><Text style={styles.label}>Nom de l’offre</Text><TabField key={formKey} value={name} onChangeText={setName} placeholder="Ex. Accès mensuel" icon="sell" autoFocus={formKey > 0} maxLength={80} /></View>
        <View style={styles.row}>
          <View style={styles.half}><Text style={styles.label}>Prix (FCFA)</Text><TabField value={priceXaf} onChangeText={(value) => setPriceXaf(value.replace(/\D/g, ''))} placeholder="2500" icon="payments" keyboardType="number-pad" /></View>
          <View style={styles.half}><Text style={styles.label}>Durée (jours)</Text><TabField value={durationDays} onChangeText={(value) => setDurationDays(value.replace(/\D/g, ''))} placeholder="30" icon="schedule" keyboardType="number-pad" /></View>
        </View>
        <View style={styles.fieldGroup}><Text style={styles.label}>Description</Text><TabField value={description} onChangeText={setDescription} placeholder="Quels avantages sont inclus ?" multiline maxLength={500} /></View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Contenus inclus <Text style={styles.optional}>(facultatif)</Text></Text>
          {contents.isLoading ? <TabSkeleton height={40} /> : contents.error || !contents.data?.length ? <Text style={styles.hint}>Publie d’abord une vidéo pour pouvoir l’ajouter à l’offre.</Text> : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{contents.data.map((item) => <TabChip key={item.id} label={item.title} active={selectedContentIds.includes(item.id)} onPress={() => toggleContent(item.id)} />)}</ScrollView>
          )}
        </View>
        {errorMsg ? <Text style={styles.error} accessibilityRole="alert">{errorMsg}</Text> : null}
        <TabButton label="Publier l’offre" icon="sell" loading={saving} onPress={() => void handleCreateOffer()} />
      </TabPanel>

      <View style={styles.offerSection}>
        <TabSection title={`Offres publiées${offers.length ? ` · ${offers.length}` : ''}`} />
        {offersQuery.isLoading ? <View style={styles.list}><TabSkeleton height={115} /><TabSkeleton height={115} /></View> : offersQuery.error ? <TabEmpty icon="refresh" title="Offres indisponibles" message="Vérifie ta connexion puis réessaie." action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void offersQuery.refetch()} />} /> : offers.length === 0 ? <TabEmpty icon="sell" title="Aucune offre pour le moment" message="Crée une première formule pour proposer tes contenus à ta communauté." /> : (
          <View style={styles.list}>{offers.map((offer) => { const badge = offerBadge(offer.status); return <TabPanel key={offer.id} style={styles.offerCard}><View style={styles.offerHead}><View style={styles.offerNames}><Text style={styles.offerName} numberOfLines={1}>{offer.name}</Text><Text style={styles.offerMeta}>{offer.duration_days} jours d’accès</Text></View><Text style={styles.price}>{formatXaf(offer.price_xaf)}</Text></View><View style={styles.offerFooter}><TabBadge label={badge.label} tone={badge.tone} /><Pressable onPress={() => void toggleArchive(offer)} accessibilityRole="button"><Text style={styles.archiveLink}>{offer.status === 'active' ? 'Archiver' : 'Activer'}</Text></Pressable></View></TabPanel>;})}</View>
        )}
      </View>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  sectionTitle: { ...type.headlineSm, color: lightTab.ink },
  fieldGroup: { gap: 7 },
  label: { ...type.labelMd, color: lightTab.body },
  optional: { ...type.bodySm, color: lightTab.muted },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, gap: 7 },
  chips: { gap: 8, paddingRight: 18 },
  hint: { ...type.bodySm, color: lightTab.muted },
  error: { ...type.bodySm, color: lightTab.danger },
  offerSection: { gap: 13 },
  list: { gap: 11 },
  offerCard: { gap: 14 },
  offerHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  offerNames: { flex: 1, gap: 4 },
  offerName: { ...type.headlineSm, color: lightTab.ink },
  offerMeta: { ...type.bodySm, color: lightTab.muted },
  price: { ...type.labelLg, color: lightTab.ink },
  offerFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: lightTab.line, paddingTop: 11 },
  archiveLink: { ...type.labelMd, color: lightTab.body },
});
