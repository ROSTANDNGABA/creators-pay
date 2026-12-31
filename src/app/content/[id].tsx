/**
 * content/[id] — Détail de contenu (maquette Stitch « lecteur_vid_o_payant »).
 * Accès : RPC get_content_source via useContent — une source non nulle signifie
 * accès autorisé (gratuit, abonné actif, propriétaire ou admin). Le client ne
 * décide JAMAIS de l'accès : verrou = source null, exactement comme l'original.
 * Signalement conservé : Modal motif + description → submitReport → toast.
 */
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { YouTubePlayer } from '@/components/YouTubePlayer';
import { VideoThumbnail } from '@/components/ContentCard';
import {
  AppHeader,
  Avatar,
  Badge,
  Button,
  Card,
  CardPressable,
  Chip,
  EmptyState,
  Icon,
  Screen,
  Skeleton,
  useToast,
} from '@/components/ui';
import { lightTab, TabButton, TabChip, TabDialog, TabField } from '@/components/ui/LightUI';
import { useContent } from '@/features/useContents';
import { formatXaf } from '@/lib/format';
import { submitReport } from '@/services/reportService';
import { alpha, palette, type } from '@/theme';
import type { Offer } from '@/types/database';

const REASONS = ['Contenu inapproprié', 'Droits d’auteur', 'Arnaque', 'Autre'];

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function ContentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();

  const { data, isLoading, isError, refetch } = useContent(id);
  const content = data?.content ?? null;
  const source = data?.source ?? null;
  const offers: Offer[] = data?.offers ?? [];

  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [description, setDescription] = useState('');
  const [sending, setSending] = useState(false);

  async function sendReport() {
    if (!content || sending) return;
    setSending(true);
    const res = await submitReport({
      contentId: content.id,
      creatorId: content.creator_id,
      reason,
      description,
    });
    setSending(false);
    if (res.ok) {
      toast.show('Contenu signalé. Merci.', 'success');
      setReportOpen(false);
      setDescription('');
    } else {
      toast.show(res.error, 'danger');
    }
  }

  if (isLoading) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Contenu" showBack onBack={() => router.back()} />
        <Skeleton height={220} rounded="card" />
        <Skeleton height={24} width="70%" />
        <Skeleton height={16} />
        <Skeleton height={16} width="45%" />
        <Skeleton height={64} rounded="card" />
        <Skeleton height={56} rounded="pill" />
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Contenu" showBack onBack={() => router.back()} />
        <EmptyState
          icon="refresh"
          title="Chargement impossible"
          message="Vérifiez votre connexion puis réessayez."
          action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void refetch() }}
        />
      </Screen>
    );
  }

  if (!content) {
    return (
      <Screen scroll contentStyle={styles.content}>
        <AppHeader title="Contenu" showBack onBack={() => router.back()} />
        <EmptyState icon="video_library" title="Contenu introuvable" message="Ce contenu n’existe plus ou n’est pas accessible." />
      </Screen>
    );
  }

  const creatorUsername = content.creators?.username ?? null;
  return (
    <Screen scroll contentStyle={styles.content}>
      <AppHeader title="Contenu" showBack onBack={() => router.back()} />

      {source ? (
        <View testID="player">
          <YouTubePlayer videoId={source.youtube_video_id} height={220} />
        </View>
      ) : (
        <View testID="locked" style={styles.stack}>
          <Card glow="primary" padding={20}>
            <View style={styles.lockCol}>
              <View style={styles.lockPill}>
                <Icon name="lock" size={32} color={palette.primary} />
              </View>
              <Badge label="Réservé aux abonnés" tone="primary" />
              <Text style={styles.lockMessage}>
                {`Abonnez-vous à @${creatorUsername ?? 'ce créateur'} pour accéder à ce contenu exclusif.`}
              </Text>
              <VideoThumbnail item={content} featured />
            </View>
          </Card>

          {offers.map((offer) => (
            <Card key={offer.id} level="low" padding={12}>
              <Button
                label={`${offer.name} · ${formatXaf(offer.price_xaf)}`}
                icon="payments"
                full
                onPress={() => router.push(`/checkout/${offer.id}` as never)}
              />
            </Card>
          ))}

          {offers.length === 0 ? (
            <EmptyState
              icon="sell"
              title="Aucune offre disponible"
              message="Ce créateur n’a pas encore d’offre d’abonnement active."
            />
          ) : null}
        </View>
      )}

      <Card level="default" padding={16}>
        <View style={styles.metaCol}>
          <View style={styles.badgesRow}>
            {content.access_type === 'free' ? (
              <Badge label="Gratuit" tone="success" />
            ) : (
              <Badge label="Abonnement" tone="primary" />
            )}
            {content.categories ? <Chip label={content.categories.name} /> : null}
          </View>
          <Text style={styles.title}>{content.title}</Text>
          {content.description ? <Text style={styles.description}>{content.description}</Text> : null}
        </View>
      </Card>

      <CardPressable
        level="low"
        padding={12}
        onPress={() => router.push(`/creator/${content.creator_id}` as never)}
      >
        <View style={styles.creatorRow}>
          <Avatar
            uri={content.creators?.profiles?.avatar_url ?? undefined}
            initials={initialsOf(
              content.creators?.profiles?.display_name ?? creatorUsername ?? 'CP'
            )}
            size={44}
            verified={content.creators?.status === 'approved'}
          />
          <View style={styles.creatorTexts}>
            <Text style={styles.creatorHandle} numberOfLines={1}>
              @{creatorUsername ?? 'créateur'}
            </Text>
            {content.creators?.profiles?.display_name ? (
              <Text style={styles.creatorName} numberOfLines={1}>
                {content.creators.profiles.display_name}
              </Text>
            ) : null}
          </View>
          <Icon name="chevron_right" size={20} color={palette.textTertiary} />
        </View>
      </CardPressable>

      <Button label="Signaler" variant="ghost" icon="flag" full onPress={() => setReportOpen(true)} />

      <TabDialog
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Signaler ce contenu"
        actions={<><TabButton label="Annuler" variant="secondary" style={styles.modalAction} onPress={() => setReportOpen(false)} /><TabButton label="Envoyer" loading={sending} style={styles.modalAction} onPress={() => void sendReport()} /></>}
      >
        <Text style={styles.modalLabel}>Motif du signalement</Text>
        <View style={styles.reasonsWrap}>
          {REASONS.map((r) => (
            <TabChip key={r} label={r} active={r === reason} onPress={() => setReason(r)} />
          ))}
        </View>
        <TabField
          value={description}
          onChangeText={setDescription}
          placeholder="Description (facultatif)"
          multiline
        />
      </TabDialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  stack: { gap: 12 },
  lockCol: { alignItems: 'center', gap: 12 },
  lockPill: {
    width: 64,
    height: 64,
    borderRadius: 9999,
    backgroundColor: alpha.primary12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockMessage: { ...type.bodyMd, color: palette.textSecondary, textAlign: 'center' },
  metaCol: { gap: 10 },
  badgesRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  title: { ...type.headlineMd, color: palette.textPrimary },
  description: { ...type.bodyLg, color: palette.textSecondary },
  creatorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  creatorTexts: { flex: 1, gap: 1 },
  creatorHandle: { ...type.labelLg, color: palette.textPrimary },
  creatorName: { ...type.bodySm, color: palette.textTertiary },
  modalLabel: { ...type.labelMd, color: lightTab.body },
  reasonsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalAction: { flex: 1, paddingHorizontal: 8 },
});
