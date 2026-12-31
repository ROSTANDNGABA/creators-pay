import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { Icon, useToast } from '@/components/ui';
import { lightTab, TabButton, TabChip, TabField, TabHeader, TabPage, TabPanel, TabSegmented, TabSwitch, TabSkeleton } from '@/components/ui/LightUI';
import { useAuth } from '@/context/AuthContext';
import { useMyProfile } from '@/features/useCreators';
import { useCategories } from '@/features/useContents';
import { createCreatorContent } from '@/services/contentService';
import { pickAndUploadImage } from '@/services/storageService';
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from '@/utils/youtube';
import type { ContentAccess } from '@/types/database';
import { type } from '@/theme';

export default function NewContentScreen() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const profile = useMyProfile(user?.id);
  const categories = useCategories();
  const [title, setTitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategoryOverride, setSelectedCategoryOverride] = useState<string | null>(null);
  const [accessType, setAccessType] = useState<ContentAccess>('paid');
  const [publishNow, setPublishNow] = useState(true);
  const [customThumb, setCustomThumb] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const selectedCategoryId = selectedCategoryOverride ?? categories.data?.[0]?.id ?? null;
  const videoId = extractYouTubeVideoId(youtubeUrl);
  const previewUri = customThumb ?? (videoId ? getYouTubeThumbnailUrl(videoId) : null);

  async function pickThumb() {
    try {
      const url = await pickAndUploadImage('thumbnails');
      if (url) {
        setCustomThumb(url);
        toast.show('Miniature mise à jour.');
      }
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Image non envoyée.', 'danger');
    }
  }

  async function handleSave() {
    setErrorMsg('');
    if (!title.trim()) return setErrorMsg('Le titre est obligatoire.');
    if (!videoId) return setErrorMsg('Saisis une URL YouTube valide (youtube.com/watch?v=... ou youtu.be/...).');
    const creator = profile.data?.creator;
    if (!creator) return setErrorMsg('Profil créateur introuvable.');
    try {
      setSaving(true);
      const createdContent = await createCreatorContent(creator.id, { title, description, youtubeUrl, categoryId: selectedCategoryId, accessType, publishNow, thumbnailUrl: customThumb });
      await queryClient.invalidateQueries({ queryKey: ['creator-contents'] });
      if (accessType === 'paid') {
        toast.show('Vidéo enregistrée. Configure maintenant son offre d’abonnement.');
        router.replace({ pathname: '/(creator)/offers', params: { contentId: createdContent.id } } as never);
      } else {
        toast.show('Contenu créé.');
        router.replace('/(creator)/contents' as never);
      }
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Erreur lors de la création.', 'danger');
    } finally {
      setSaving(false);
    }
  }

  return (
    <TabPage>
      <TabHeader title="Nouveau contenu" subtitle="Prépare une vidéo pour ta communauté." back={() => router.back()} />
      <TabPanel style={styles.form}>
        <View style={styles.fieldGroup}><Text style={styles.label}>Titre de la vidéo</Text><TabField value={title} onChangeText={setTitle} placeholder="Ex. Maîtriser React Native" icon="edit" maxLength={120} /></View>
        <View style={styles.fieldGroup}><Text style={styles.label}>Lien YouTube</Text><TabField value={youtubeUrl} onChangeText={setYoutubeUrl} placeholder="https://youtube.com/watch?v=…" icon="link" autoCapitalize="none" keyboardType="url" /></View>

        {previewUri ? (
          <TabPanel style={styles.preview}>
            <Image source={{ uri: previewUri }} style={styles.previewImage} accessibilityLabel="Aperçu de la miniature" />
            {videoId ? <View style={styles.previewCaption}><Icon name="check_circle" size={15} color={lightTab.success} /><Text style={styles.previewText}>Vidéo reconnue · {videoId}</Text></View> : null}
          </TabPanel>
        ) : null}
        <TabButton label={customThumb ? 'Changer la miniature' : 'Ajouter une miniature'} icon="image" variant="secondary" onPress={() => void pickThumb()} />

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Catégorie</Text>
          {categories.isLoading ? <TabSkeleton height={40} /> : categories.error || !categories.data?.length ? <Text style={styles.hint}>Les catégories sont momentanément indisponibles.</Text> : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {categories.data.map((category) => <TabChip key={category.id} label={category.name} active={category.id === selectedCategoryId} onPress={() => setSelectedCategoryOverride(category.id)} />)}
            </ScrollView>
          )}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Accès au contenu</Text>
          <TabSegmented items={[{ label: 'Abonnement' }, { label: 'Gratuit' }]} selected={accessType === 'paid' ? 0 : 1} onChange={(index) => setAccessType(index === 0 ? 'paid' : 'free')} />
          {accessType === 'paid' ? <Text style={styles.hint}>Le prix est défini dans une offre d’abonnement. Après l’enregistrement, tu pourras choisir le tarif et inclure cette vidéo.</Text> : null}
        </View>
        <View style={styles.fieldGroup}><Text style={styles.label}>Description <Text style={styles.optional}>(facultatif)</Text></Text><TabField value={description} onChangeText={setDescription} placeholder="Présente le contenu à tes abonnés…" multiline maxLength={1000} /></View>
        <View style={styles.publishRow}><View style={styles.publishCopy}><Text style={styles.publishTitle}>Publier dès maintenant</Text><Text style={styles.hint}>Sinon, le contenu sera enregistré en brouillon.</Text></View><TabSwitch value={publishNow} onValueChange={setPublishNow} accessibilityLabel="Publier immédiatement" /></View>
        {errorMsg ? <Text style={styles.error} accessibilityRole="alert">{errorMsg}</Text> : null}
        <TabButton label={accessType === 'paid' ? 'Enregistrer et définir le prix' : 'Enregistrer le contenu'} icon={accessType === 'paid' ? 'sell' : 'save'} loading={saving} onPress={() => void handleSave()} />
      </TabPanel>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  form: { gap: 15 },
  fieldGroup: { gap: 7 },
  label: { ...type.labelMd, color: lightTab.body },
  optional: { ...type.bodySm, color: lightTab.muted },
  hint: { ...type.bodySm, color: lightTab.muted },
  chips: { gap: 8, paddingRight: 18 },
  preview: { padding: 0, overflow: 'hidden', gap: 0 },
  previewImage: { width: '100%', aspectRatio: 16 / 9, backgroundColor: lightTab.soft },
  previewCaption: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 12 },
  previewText: { ...type.bodySm, color: lightTab.success },
  publishRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
  publishCopy: { flex: 1, gap: 3 },
  publishTitle: { ...type.labelLg, color: lightTab.ink },
  error: { ...type.bodySm, color: lightTab.danger },
});
