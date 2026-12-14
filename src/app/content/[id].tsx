import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';
import { Badge, Button, Card, Chip, Input, Screen, Skeleton } from '@/components/ui';
import { getAuthorizedContentSource, getContentById } from '@/services/contentService';
import { getCreatorOffers } from '@/services/offerService';
import { submitReport } from '@/services/reportService';
import { colors, typography } from '@/theme';
import type { Content, Offer } from '@/types/database';
import { formatXaf } from '@/utils/format';
import { getYouTubeEmbedUrl } from '@/utils/youtube';

const REASONS = ['Contenu inapproprié', 'Droits d’auteur', 'Arnaque', 'Autre'];

export default function ContentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [reportMsg, setReportMsg] = useState('');

  // Le lien n'est renvoyé par la base que si l'accès est autorisé (gratuit, abonné actif, propriétaire, admin).
  const { data, isLoading: loading } = useQuery({
    queryKey: ['content', id],
    enabled: !!id,
    queryFn: async () => {
      const item = await getContentById(id!);
      if (!item) return { content: null, videoId: null, offers: [] as Offer[] };
      const [src, offs] = await Promise.all([getAuthorizedContentSource(id!), getCreatorOffers(item.creator_id, true)]);
      return { content: item as Content, videoId: src?.youtube_video_id ?? null, offers: offs };
    },
  });
  const content = data?.content ?? null;
  const videoId = data?.videoId ?? null;
  const offers = data?.offers ?? [];

  async function report() {
    if (!content) return;
    const res = await submitReport({ contentId: content.id, creatorId: content.creator_id, reason, description: details });
    setReportMsg(res.ok ? 'Merci, votre signalement a été transmis à l’équipe de modération.' : res.error);
    if (res.ok) setReporting(false);
  }

  if (loading) return <Screen><Skeleton height={220} radius={24} /><Skeleton height={24} /></Screen>;
  if (!content) return <Screen><Text style={typography.h3}>Contenu introuvable.</Text></Screen>;

  return (
    <Screen>
      {videoId ? (
        <Card level={0} style={{ padding: 0, overflow: 'hidden' }} testID="player">
          {Platform.OS === 'web' ? (
            <iframe title={content.title} src={getYouTubeEmbedUrl(videoId)} style={{ width: '100%', height: 220, border: 'none' }} allowFullScreen />
          ) : (
            <YoutubePlayer height={220} videoId={videoId} />
          )}
        </Card>
      ) : (
        <Card testID="locked" style={{ gap: 12, alignItems: 'center', padding: 28 }}>
          <Badge label="Réservé aux abonnés" tone="primary" />
          <Text style={[typography.h3, { textAlign: 'center' }]}>Ce contenu est verrouillé</Text>
          <Text style={[typography.muted, { textAlign: 'center' }]}>
            Abonnez-vous à @{content.creators?.username ?? 'ce créateur'} pour le débloquer.
          </Text>
          {offers.map((o) => (
            <Button key={o.id} label={`${o.name} · ${formatXaf(o.price_xaf)}`} onPress={() => router.push(`/checkout/${o.id}` as never)} />
          ))}
          {offers.length === 0 ? <Text style={typography.muted}>Aucune offre disponible pour le moment.</Text> : null}
        </Card>
      )}

      <Card style={{ gap: 8 }}>
        <Text style={typography.h2}>{content.title}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Badge label={content.access_type === 'free' ? 'Gratuit' : 'Payant'} tone={content.access_type === 'free' ? 'success' : 'primary'} />
          {content.categories ? <Badge label={content.categories.name} /> : null}
        </View>
        {content.description ? <Text style={typography.muted}>{content.description}</Text> : null}
        <Button label={`@${content.creators?.username ?? 'créateur'}`} variant="secondary" onPress={() => router.push(`/creator/${content.creator_id}` as never)} />
      </Card>

      {reportMsg ? <Text style={[typography.muted, { color: colors.success }]}>{reportMsg}</Text> : null}
      {reporting ? (
        <Card style={{ gap: 10 }}>
          <Text style={typography.h3}>Signaler ce contenu</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {REASONS.map((r) => <Chip key={r} label={r} selected={r === reason} onPress={() => setReason(r)} />)}
          </View>
          <Input label="Détails (facultatif)" multiline value={details} onChangeText={setDetails} />
          <Button label="Envoyer le signalement" variant="destructive" onPress={report} />
        </Card>
      ) : (
        <Button label="Signaler ce contenu" variant="secondary" onPress={() => setReporting(true)} />
      )}
    </Screen>
  );
}
