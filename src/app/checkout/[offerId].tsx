import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  Input,
  MobileMoneySelector,
  PaymentSteps,
  ProgressBar,
  Screen,
  Skeleton,
  type Operator,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { getOfferById } from '@/services/offerService';
import { initiateMobileMoneyPayment, PaymentInitError, type InitiateResult } from '@/services/subscriptionService';
import { colors, figureStyle, typography } from '@/theme';
import type { Offer } from '@/types/database';
import { formatXaf } from '@/utils/format';
import { isValidCmPhone } from '@/utils/phone';
import { paymentStateLabel, type PaymentState } from '@/utils/payment';

function newKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Paiement Mobile Money. Ce client ne confirme JAMAIS un paiement : il initie la demande,
 * puis attend que le serveur (webhook ou fournisseur) passe le paiement à « succeeded ».
 */
export default function CheckoutScreen() {
  const { offerId } = useLocalSearchParams<{ offerId: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [offer, setOffer] = useState<Offer | null>(null);
  const [loading, setLoading] = useState(true);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [payment, setPayment] = useState<InitiateResult | null>(null);
  const [idemKey, setIdemKey] = useState(newKey);

  useEffect(() => {
    (async () => {
      try {
        setOffer(offerId ? await getOfferById(offerId) : null);
      } finally {
        setLoading(false);
      }
    })();
  }, [offerId]);

  const state = usePaymentStatus(payment?.payment_id ?? null);

  async function submit() {
    setError('');
    if (!operator) return setError('Choisissez MTN MoMo ou Orange Money.');
    if (!isValidCmPhone(phone)) return setError('Numéro invalide : 9 chiffres commençant par 6 (ex. 677 12 34 56).');
    if (!offerId || !user) return;
    try {
      setSubmitting(true);
      const res = await initiateMobileMoneyPayment({ offerId, phone, operator, idempotencyKey: idemKey });
      setPayment(res);
    } catch (e) {
      setError(e instanceof PaymentInitError ? e.message : 'Le paiement n’a pas pu être lancé.');
    } finally {
      setSubmitting(false);
    }
  }

  function retry() {
    setIdemKey(newKey());
    setPayment(null);
    setError('');
  }

  if (loading) {
    return (
      <Screen>
        <Skeleton height={120} radius={24} />
        <Skeleton height={56} radius={9999} />
      </Screen>
    );
  }
  if (!offer) {
    return (
      <Screen>
        <Text style={typography.h3}>Offre introuvable.</Text>
        <Button label="Retour" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const summary = (
    <Card>
      <Text style={typography.label}>Offre</Text>
      <Text style={typography.h3}>{offer.name}</Text>
      <Text style={typography.muted}>@{offer.creators?.username} · {offer.duration_days} jours</Text>
      <Text style={[figureStyle, { color: colors.text, fontSize: 28, marginTop: 8 }]} testID="checkout-amount">{formatXaf(offer.price_xaf)}</Text>
    </Card>
  );

  if (payment) {
    return (
      <Screen>
        <PaymentSteps currentStep={state === 'succeeded' ? 3 : 2} />
        {summary}
        <StatusPanel state={state} reference={payment.provider_reference} />
        {state === 'succeeded' ? (
          <>
            <Button label="Voir le reçu" onPress={() => router.replace(`/receipt/${payment.payment_id}` as never)} />
            <Button label="Accéder aux contenus" variant="secondary" onPress={() => router.replace('/(tabs)/subscriptions')} />
          </>
        ) : null}
        {state === 'failed' || state === 'cancelled' || state === 'expired' ? (
          <>
            <Button label="Réessayer" onPress={retry} />
            <Button label="Retour" variant="secondary" onPress={() => router.back()} />
          </>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen>
      <PaymentSteps currentStep={2} />
      {summary}
      <Text style={typography.label}>Opérateur</Text>
      <MobileMoneySelector value={operator} onChange={setOperator} />
      <Input label="Numéro Mobile Money" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="6 77 12 34 56" error={error || undefined} testID="phone-input" />
      <Text style={typography.muted}>Vous recevrez une demande de confirmation sur ce numéro. Votre abonnement ne s’active qu’après confirmation du paiement.</Text>
      <Button label={`Payer ${formatXaf(offer.price_xaf)}`} onPress={submit} loading={submitting} testID="pay-button" />
    </Screen>
  );
}

export function StatusPanel({ state, reference }: { state: PaymentState; reference: string }) {
  const tone = state === 'succeeded' ? 'success' : state === 'pending' ? 'pending' : 'failure';
  const message =
    state === 'pending'
      ? 'Validez la demande sur votre téléphone. Cette page se met à jour automatiquement.'
      : state === 'succeeded'
        ? 'Votre abonnement est actif.'
        : state === 'cancelled'
          ? 'Vous avez annulé le paiement. Aucun montant n’a été débité.'
          : state === 'expired'
            ? 'Nous n’avons pas reçu de confirmation à temps. Si vous avez été débité, le paiement sera régularisé automatiquement ; sinon réessayez.'
            : 'Le paiement a échoué. Aucun abonnement n’a été activé.';
  return (
    <Card testID={`status-${state}`} style={{ gap: 10 }}>
      <Badge label={paymentStateLabel(state)} tone={tone} />
      {state === 'pending' ? (
        <View style={{ gap: 10 }}>
          <ActivityIndicator color={colors.primary} />
          <ProgressBar value={0.5} />
        </View>
      ) : null}
      <Text style={typography.body}>{message}</Text>
      <Text style={typography.label}>Réf. {reference}</Text>
    </Card>
  );
}
