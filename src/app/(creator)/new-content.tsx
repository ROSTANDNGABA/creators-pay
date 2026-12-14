import { useRouter, type Href } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { pickAndUploadImage } from '../../services/storageService';
import { useAuth } from '../../context/AuthContext';
import {
  createCreatorContent,
  getCategories,
} from '../../services/contentService';
import { getMyCreatorProfile } from '../../services/creatorService';
import type { Category, ContentAccess } from '../../types/database';
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
} from '../../utils/youtube';
import { colors, withAlpha } from '@/theme';

export default function NewContentScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [accessType, setAccessType] = useState<ContentAccess>('paid');
  const [publishNow, setPublishNow] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [customThumb, setCustomThumb] = useState<string | null>(null);

  useEffect(() => {
    getCategories()
      .then((cats) => {
        setCategories(cats);
        if (cats.length > 0) setSelectedCategoryId(cats[0].id);
      })
      .catch(() => {});
  }, []);

  const videoId = extractYouTubeVideoId(youtubeUrl);

  async function handleSave() {
    if (!user?.id) return;
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('Le titre est obligatoire.');
      return;
    }
    if (!videoId) {
      setErrorMsg('Saisis une URL YouTube valide (youtube.com/watch?v=... ou youtu.be/...).');
      return;
    }

    try {
      setSaving(true);
      const creator = await getMyCreatorProfile(user.id);
      if (!creator) throw new Error('Profil créateur introuvable.');

      await createCreatorContent(creator.id, {
        title,
        description,
        youtubeUrl,
        categoryId: selectedCategoryId,
        accessType,
        publishNow,
        thumbnailUrl: customThumb,
      });

      router.replace('/(creator)/contents' as Href);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erreur lors de la création.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Titre de la vidéo</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="Ex: Maîtriser React Native en 2026"
      />

      <Text style={styles.label}>Lien YouTube</Text>
      <TextInput
        style={styles.input}
        value={youtubeUrl}
        onChangeText={setYoutubeUrl}
        autoCapitalize="none"
        placeholder="https://www.youtube.com/watch?v=..."
      />

      {videoId && (
        <View style={styles.previewCard}>
          <Image
            source={{ uri: getYouTubeThumbnailUrl(videoId) }}
            style={styles.thumbnail}
          />
          <Text style={styles.previewText}>ID YouTube détecté : {videoId}</Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        style={styles.chip}
        onPress={async () => {
          try {
            setErrorMsg('');
            const url = await pickAndUploadImage('thumbnails');
            if (url) setCustomThumb(url);
          } catch (e) {
            setErrorMsg(e instanceof Error ? e.message : 'Image non envoyée.');
          }
        }}
      >
        <Text style={styles.chipText}>{customThumb ? 'Miniature personnalisée ✓ (changer)' : 'Choisir une miniature (facultatif)'}</Text>
      </Pressable>

      <Text style={styles.label}>Catégorie</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsRow}
      >
        {categories.map((cat) => {
          const active = cat.id === selectedCategoryId;
          return (
            <Pressable
              key={cat.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSelectedCategoryId(cat.id)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.label}>Type d’accès</Text>
      <View style={styles.segmentRow}>
        <Pressable
          style={[styles.segment, accessType === 'free' && styles.segmentActive]}
          onPress={() => setAccessType('free')}
        >
          <Text
            style={[
              styles.segmentText,
              accessType === 'free' && styles.segmentTextActive,
            ]}
          >
            Gratuit
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segment, accessType === 'paid' && styles.segmentActive]}
          onPress={() => setAccessType('paid')}
        >
          <Text
            style={[
              styles.segmentText,
              accessType === 'paid' && styles.segmentTextActive,
            ]}
          >
            Payant (Abonnés)
          </Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={description}
        onChangeText={setDescription}
        multiline
        placeholder="Décris le contenu de cette vidéo..."
      />

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Publier immédiatement</Text>
        <Switch
          value={publishNow}
          onValueChange={setPublishNow}
          trackColor={{ true: colors.primary, false: colors.border }}
          thumbColor={publishNow ? colors.primary : colors.bg}
        />
      </View>

      {errorMsg !== '' && <Text style={styles.errorText}>{errorMsg}</Text>}

      <Pressable
        style={[styles.button, saving && styles.disabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color={colors.text} />
        ) : (
          <Text style={styles.buttonText}>Enregistrer le contenu</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    marginBottom: 14,
  },
  textArea: { minHeight: 90, textAlignVertical: 'top' },
  previewCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  thumbnail: { width: '100%', height: 180, backgroundColor: colors.well },
  previewText: { padding: 10, fontSize: 12, color: colors.success, fontWeight: '600' },
  chipsRow: { marginBottom: 14 },
  chip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.text, fontWeight: '600' },
  chipTextActive: { color: colors.text },
  segmentRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  segment: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: withAlpha(colors.primary, 0.12), borderColor: colors.primary },
  segmentText: { color: colors.textMuted, fontWeight: '600', fontSize: 14 },
  segmentTextActive: { color: colors.primary, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  switchLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  errorText: { color: colors.failure, fontSize: 14, marginBottom: 12 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
