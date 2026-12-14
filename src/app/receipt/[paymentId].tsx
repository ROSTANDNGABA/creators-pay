import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Share, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, Screen, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { getMyPayments } from '@/services/subscriptionService';
import { figureStyle, typography, colors } from '@/theme';
import { formatDateTimeFr, formatXaf } from '@/utils/format';
import { buildReceiptText } from '@/utils/receipt';

export default function ReceiptScreen() {
  const { paymentId } = useLocalSearchParams<{ paymentId: string }>();
  const { user } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ['payments', user?.id], queryFn: () => getMyPayments(user!.id), enabled: !!user });
  const p = data?.find((x) => x.id === paymentId);

  if (isLoading) return <Screen><Skeleton height={200} radius={24} /></Screen>;
  if (!p) return <Screen><Text style={typography.h3}>Reçu introuvable.</Text></Screen>;
  const offer = p.subscriptions?.offers;
  const ok = p.status === 'succeeded';

  return (
    <Screen>
      <Card style={{ gap: 12 }}>
        <Badge label={ok ? 'Payé' : p.status === 'pending' ? 'En attente' : 'Non abouti'} tone={ok ? 'success' : p.status === 'pending' ? 'pending' : 'failure'} />
        <Text style={[figureStyle, { color: colors.text, fontSize: 32 }]}>{formatXaf(p.amount_xaf)}</Text>
        <Row k="Offre" v={offer?.name ?? '—'} />
        <Row k="Créateur" v={offer?.creators?.username ? `@${offer.creators.username}` : '—'} />
        <Row k="Date" v={formatDateTimeFr(p.paid_at ?? p.created_at)} />
        <Row k="Moyen de paiement" v={p.provider === 'mtn_momo' ? 'MTN MoMo' : p.provider === 'orange_money' ? 'Orange Money' : p.provider} />
        <Row k="Référence" v={p.provider_reference ?? '—'} />
      </Card>
      <Button label="Partager le reçu" variant="secondary" onPress={() => void Share.share({ message: buildReceiptText(p) })} />
    </Screen>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={typography.muted}>{k}</Text>
      <Text style={[typography.body, { flexShrink: 1, textAlign: 'right' }]}>{v}</Text>
    </View>
  );
}
