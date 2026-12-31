import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { useToast } from '@/components/ui';
import { lightTab, TabBadge, TabButton, TabEmpty, TabField, TabHeader, TabPage, TabPanel, TabSkeleton } from '@/components/ui/LightUI';
import { useAuth } from '@/context/AuthContext';
import { useMyCreatorRequests, useMyProfile } from '@/features/useCreators';
import { formatDateFr } from '@/lib/dates';
import { submitCreatorRequest } from '@/services/creatorService';
import { useSessionStore } from '@/store/session';
import type { CreatorStatus } from '@/types/database';
import { type } from '@/theme';

function requestBadge(status: CreatorStatus): { label: string; tone: 'warning' | 'success' | 'danger' } {
  if (status === 'pending') return { label: 'En attente', tone: 'warning' };
  if (status === 'approved') return { label: 'Approuvée', tone: 'success' };
  if (status === 'rejected') return { label: 'Refusée', tone: 'danger' };
  return { label: 'Suspendue', tone: 'danger' };
}

export default function BecomeCreator() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const profileQuery = useMyProfile(user?.id);
  const requestsQuery = useMyCreatorRequests(user?.id);
  const creator = profileQuery.data?.creator ?? null;
  const requests = requestsQuery.data ?? [];
  const [username, setUsername] = useState('');
  const [description, setDescription] = useState('');
  const [motivation, setMotivation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialized || profileQuery.isLoading || profileQuery.data === undefined) return;
    // Préremplit les champs une seule fois quand le profil est disponible.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUsername(creator?.username ?? '');
    setDescription(creator?.description ?? '');
    setInitialized(true);
  }, [initialized, profileQuery.isLoading, profileQuery.data, creator]);

  useEffect(() => {
    if (!profileQuery.isSuccess || creator?.status !== 'approved') return;

    // Après validation, ne laisse pas le créateur sur le formulaire de candidature.
    // Synchronise d'abord la garde locale puis ouvre l'onglet Studio.
    const current = useSessionStore.getState();
    if (current.creator?.id !== creator.id || current.creator.status !== 'approved') {
      current.setProfileInfo({
        creator: { id: creator.id, status: 'approved' },
        suspended: current.suspended,
      });
    }
    router.replace('/(tabs)/studio' as never);
  }, [creator, profileQuery.isSuccess, router]);

  const hasPending = creator?.status === 'pending' || requests.some((request) => request.status === 'pending');
  const loading = profileQuery.isLoading || requestsQuery.isLoading;

  async function handleSubmit() {
    if (!user?.id) return;
    setError('');
    if (!username.trim() || !motivation.trim()) {
      setError("Renseigne un nom d'utilisateur créateur et ta motivation.");
      return;
    }
    try {
      setSubmitting(true);
      await submitCreatorRequest(user.id, { username, description, motivation, portfolio_url: portfolioUrl });
      setMotivation('');
      toast.show('Demande envoyée.');
      await queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      await queryClient.invalidateQueries({ queryKey: ['creator-requests'] });
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Impossible d'envoyer la demande.", 'danger');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <TabPage>
      <TabHeader title="Devenir créateur" subtitle="Présente ta chaîne et rejoins Creators Pay." back={() => router.back()} />
      {loading ? (
        <TabPanel style={styles.form}><TabSkeleton height={24} width="62%" /><TabSkeleton height={54} /><TabSkeleton height={110} /><TabSkeleton height={110} /><TabSkeleton height={54} /></TabPanel>
      ) : profileQuery.isError || requestsQuery.isError ? (
        <TabEmpty icon="refresh" title="Impossible de charger ton profil" message="Vérifie ta connexion puis réessaie." action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => { void profileQuery.refetch(); void requestsQuery.refetch(); }} />} />
      ) : creator?.status === 'approved' ? (
        <TabPanel style={styles.form}><TabBadge label="Profil vérifié" tone="success" icon="verified" /><Text style={styles.title}>Ton espace créateur est prêt.</Text><Text style={styles.body}>Gère tes contenus, tes offres et tes revenus depuis le Studio.</Text><TabButton label="Ouvrir le Studio" icon="query_stats" onPress={() => router.push('/(tabs)/studio' as never)} /></TabPanel>
      ) : (
        <TabPanel style={styles.form}>
          <Text style={styles.title}>Parle-nous de ton projet</Text>
          <Text style={styles.body}>Nous vérifions chaque profil avant l’activation de la monétisation.</Text>
          {hasPending ? (
            <View style={styles.pendingBox}><TabBadge label="Demande en cours" tone="warning" icon="hourglass_top" /><Text style={styles.body}>Ta demande est en cours d’examen. Nous te tiendrons informé de son statut.</Text></View>
          ) : (
            <>
              <View style={styles.fieldGroup}><Text style={styles.label}>Nom de créateur</Text><TabField value={username} onChangeText={setUsername} placeholder="mon_nom_de_createur" icon="badge" autoCapitalize="none" editable={!creator} /></View>
              <View style={styles.fieldGroup}><Text style={styles.label}>Ta chaîne et tes contenus</Text><TabField value={description} onChangeText={setDescription} placeholder="Quel type de vidéos proposes-tu ?" multiline maxLength={500} /></View>
              <View style={styles.fieldGroup}><Text style={styles.label}>Pourquoi rejoindre Creators Pay ?</Text><TabField value={motivation} onChangeText={setMotivation} placeholder="Présente ton projet et ta communauté…" multiline maxLength={800} /></View>
              <View style={styles.fieldGroup}><Text style={styles.label}>Lien de portfolio <Text style={styles.optional}>(facultatif)</Text></Text><TabField value={portfolioUrl} onChangeText={setPortfolioUrl} placeholder="https://youtube.com/@…" icon="link" keyboardType="url" autoCapitalize="none" /></View>
              {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
              <TabButton label="Envoyer ma demande" icon="arrow_forward" loading={submitting} onPress={() => void handleSubmit()} />
            </>
          )}
        </TabPanel>
      )}

      <View style={styles.historySection}>
        <Text style={styles.title}>Historique des demandes</Text>
        {requests.length === 0 ? <Text style={styles.body}>Tes demandes et leur statut apparaîtront ici.</Text> : (
          <View style={styles.requestList}>
            {requests.map((request) => {
              const badge = requestBadge(request.status);
              return <TabPanel key={request.id} style={styles.requestCard}><View style={styles.requestHeader}><TabBadge label={badge.label} tone={badge.tone} /><Text style={styles.date}>{formatDateFr(request.created_at)}</Text></View>{request.motivation ? <Text style={styles.body} numberOfLines={3}>{request.motivation}</Text> : null}{request.rejection_reason ? <Text style={styles.error}>Motif : {request.rejection_reason}</Text> : null}</TabPanel>;
            })}
          </View>
        )}
      </View>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  title: { ...type.headlineSm, color: lightTab.ink },
  body: { ...type.bodyMd, color: lightTab.muted },
  fieldGroup: { gap: 7 },
  label: { ...type.labelMd, color: lightTab.body },
  optional: { ...type.bodySm, color: lightTab.muted },
  error: { ...type.bodySm, color: lightTab.danger },
  pendingBox: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: lightTab.warningSurface },
  historySection: { gap: 12 },
  requestList: { gap: 10 },
  requestCard: { padding: 14, gap: 9 },
  requestHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  date: { ...type.bodySm, color: lightTab.muted },
});
