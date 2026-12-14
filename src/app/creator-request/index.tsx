import { useRouter, type Href } from 'expo-router';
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
import {
  getMyCreatorProfile,
  getMyCreatorRequests,
  submitCreatorRequest,
} from '../../services/creatorService';
import type { Creator, CreatorRequest } from '../../types/database';
import { formatDateFr } from '../../utils/format';
import { colors, withAlpha } from '@/theme';

export default function CreatorRequestScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [creator, setCreator] = useState<Creator | null>(null);
  const [requests, setRequests] = useState<CreatorRequest[]>([]);
  const [username, setUsername] = useState('');
  const [description, setDescription] = useState('');
  const [motivation, setMotivation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [c, reqs] = await Promise.all([
        getMyCreatorProfile(user.id),
        getMyCreatorRequests(user.id),
      ]);
      setCreator(c);
      setRequests(reqs);
      if (c?.username) setUsername(c.username);
      if (c?.description) setDescription(c.description);
    } catch (err) {
      setHasError(true);
      setMessage(
        err instanceof Error ? err.message : 'Erreur lors du chargement.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    // Chargement initial des données du profil : le setState se produit après l'attente réseau.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function handleSubmit() {
    if (!user?.id) return;
    setMessage('');
    setHasError(false);

    if (!username.trim() || !motivation.trim()) {
      setHasError(true);
      setMessage("Renseigne un nom d'utilisateur créateur et ta motivation.");
      return;
    }

    try {
      setSubmitting(true);
      const result = await submitCreatorRequest(user.id, {
        username,
        description,
        motivation,
        portfolio_url: portfolioUrl,
      });
      setCreator(result.creator);
      setRequests((prev) => [result.request, ...prev]);
      setMotivation('');
      setMessage(
        'Ta demande de statut créateur a bien été envoyée. Un administrateur va l’examiner.'
      );
    } catch (err) {
      setHasError(true);
      setMessage(
        err instanceof Error ? err.message : "Impossible d'envoyer la demande."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const hasPending =
    creator?.status === 'pending' ||
    requests.some((r) => r.status === 'pending');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {creator?.status === 'approved' ? (
        <View style={styles.card}>
          <Text style={styles.title}>Tu es déjà créateur approuvé !</Text>
          <Text style={styles.subtitle}>
            Tu peux publier des vidéos YouTube, créer des offres et suivre tes revenus.
          </Text>
          <Pressable
            style={styles.button}
            onPress={() => router.replace('/(creator)/dashboard' as Href)}
          >
            <Text style={styles.buttonText}>Aller à mon espace créateur</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.title}>Demande de statut créateur</Text>
          <Text style={styles.subtitle}>
            Un administrateur doit valider ton profil avant que tu puisses publier
            des contenus payants.
          </Text>

          {hasPending ? (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                Une demande est déjà en cours d’examen pour @{creator?.username}.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.label}>Nom d’utilisateur créateur</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                placeholder="ex: studio_alex"
                editable={!creator}
              />

              <Text style={styles.label}>Description de ta chaîne</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                multiline
                placeholder="Quel type de contenus proposes-tu ?"
              />

              <Text style={styles.label}>Motivation</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={motivation}
                onChangeText={setMotivation}
                multiline
                placeholder="Explique ton projet de créateur..."
              />

              <Text style={styles.label}>Lien portfolio / YouTube (optionnel)</Text>
              <TextInput
                style={styles.input}
                value={portfolioUrl}
                onChangeText={setPortfolioUrl}
                autoCapitalize="none"
                placeholder="https://youtube.com/@..."
              />

              {message !== '' && (
                <Text
                  style={[
                    styles.feedback,
                    hasError ? styles.errorText : styles.successText,
                  ]}
                >
                  {message}
                </Text>
              )}

              <Pressable
                style={[styles.button, submitting && styles.disabled]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={colors.text} />
                ) : (
                  <Text style={styles.buttonText}>Envoyer la demande</Text>
                )}
              </Pressable>
            </>
          )}
        </View>
      )}

      {requests.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Historique des demandes</Text>
          {requests.map((req) => (
            <View key={req.id} style={styles.reqItem}>
              <View style={styles.reqHeader}>
                <Text style={styles.reqStatus}>{req.status.toUpperCase()}</Text>
                <Text style={styles.reqDate}>{formatDateFr(req.created_at)}</Text>
              </View>
              {req.motivation && <Text style={styles.reqMotivation}>{req.motivation}</Text>}
              {req.rejection_reason && (
                <Text style={styles.reqRejection}>
                  Motif : {req.rejection_reason}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { fontSize: 19, fontWeight: '800', color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: colors.textMuted, lineHeight: 20, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    marginBottom: 14,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  infoBox: {
    backgroundColor: withAlpha(colors.primary, 0.12),
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: withAlpha(colors.primary, 0.4),
  },
  infoText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  feedback: { fontSize: 14, marginBottom: 12 },
  errorText: { color: colors.failure },
  successText: { color: colors.success },
  reqItem: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  reqHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  reqStatus: { fontSize: 12, fontWeight: '700', color: colors.primary },
  reqDate: { fontSize: 12, color: colors.textFaint },
  reqMotivation: { fontSize: 14, color: colors.text },
  reqRejection: { fontSize: 13, color: colors.failure, marginTop: 4 },
});
