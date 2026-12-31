import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { lightTab, TabBadge, TabButton, TabChip, TabEmpty, TabField, TabHeader, TabPage, TabPanel, TabSkeleton } from '@/components/ui/LightUI';
import { useInitiatePayment } from '@/features/usePayments';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { formatXaf } from '@/lib/format';
import { getOfferById } from '@/services/offerService';
import { PaymentInitError, type InitiateResult } from '@/services/subscriptionService';
import { type } from '@/theme';
import { isValidCmPhone } from '@/utils/phone';
import { paymentStateLabel, type PaymentState } from '@/utils/payment';

function newKey(): string { return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`; }
const BACKEND_OPERATOR: Record<'orange' | 'mtn', 'orange_money' | 'mtn_momo'> = { orange: 'orange_money', mtn: 'mtn_momo' };
const STATUS_MESSAGES: Record<PaymentState, string> = {
  pending: 'Valide la demande sur ton téléphone. Cette page se met à jour automatiquement.',
  succeeded: 'Ton abonnement est actif.',
  failed: 'Le paiement a échoué. Aucun abonnement n’a été activé.',
  cancelled: 'Tu as annulé le paiement. Aucun montant n’a été débité.',
  expired: 'Nous n’avons pas reçu de confirmation à temps. Si tu as été débité, le paiement sera régularisé automatiquement ; sinon réessaie.',
};

function StepIndicator({ reached }: { reached: 2 | 3 }) {
  const steps = [{ label: 'Offre', icon: 'sell' }, { label: 'Paiement', icon: 'phone_android' }, { label: 'Confirmation', icon: 'check_circle' }];
  return <View style={styles.steps}>{steps.map((step, index) => { const done = index < reached - 1; const active = index === reached - 1; return <React.Fragment key={step.label}>{index > 0 ? <View style={[styles.stepLine, index < reached && styles.stepLineOn]} /> : null}<View style={styles.stepItem}><View style={[styles.stepDot, (done || active) && styles.stepDotActive]}><Icon name={done ? 'check' : step.icon} size={14} color={done || active ? lightTab.bg : lightTab.muted} /></View><Text style={[styles.stepLabel, (done || active) && styles.stepLabelActive]}>{step.label}</Text></View></React.Fragment>;})}</View>;
}

export default function CheckoutScreen() {
  const { offerId } = useLocalSearchParams<{ offerId: string }>();
  const router = useRouter();
  const offerQuery = useQuery({ queryKey: ['offer', offerId ?? ''], queryFn: () => getOfferById(offerId as string), enabled: !!offerId });
  const offer = offerQuery.data ?? null;
  const [operator, setOperator] = useState<'orange' | 'mtn' | null>(null);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [payment, setPayment] = useState<InitiateResult | null>(null);
  const [idemKey, setIdemKey] = useState(newKey);
  const initiate = useInitiatePayment();
  const state = usePaymentStatus(payment?.payment_id ?? null);

  function submit() {
    setError('');
    if (!operator) { setError('Choisis MTN MoMo ou Orange Money.'); return; }
    if (!isValidCmPhone(phone)) { setError('Numéro invalide : 9 chiffres commençant par 6.'); return; }
    if (!offerId) return;
    setSubmitting(true);
    initiate.mutate({ offerId, phone: phone.trim(), operator: BACKEND_OPERATOR[operator], idempotencyKey: idemKey }, {
      onSuccess: (result) => setPayment(result),
      onError: (err) => setError(err instanceof PaymentInitError ? err.message : 'Le paiement n’a pas pu être lancé.'),
      onSettled: () => setSubmitting(false),
    });
  }

  function retry() { setIdemKey(newKey()); setPayment(null); setError(''); }

  if (offerQuery.isLoading) return <TabPage><TabHeader title="Paiement" subtitle="Paiement Mobile Money" back={() => router.back()} /><StepIndicator reached={2} /><TabSkeleton height={142} /><TabSkeleton height={240} /><TabSkeleton height={54} /></TabPage>;
  if (offerQuery.isError) return <TabPage><TabHeader title="Paiement" back={() => router.back()} /><TabEmpty icon="refresh" title="Offre indisponible" message="L’offre n’a pas pu être chargée." action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void offerQuery.refetch()} />} /></TabPage>;
  if (!offer) return <TabPage><TabHeader title="Paiement" back={() => router.back()} /><TabEmpty icon="sell" title="Offre introuvable" message="Cette offre n’existe plus ou n’est plus active." action={<TabButton label="Retour" icon="arrow_back" variant="secondary" onPress={() => router.back()} />} /></TabPage>;

  return (
    <TabPage>
      <TabHeader title={payment ? 'Confirmation' : 'Paiement'} subtitle={payment ? 'Suis ta demande jusqu’à son statut final.' : 'Choisis ton opérateur et confirme le numéro.'} back={() => router.back()} />
      <StepIndicator reached={payment && state === 'succeeded' ? 3 : 2} />
      <TabPanel style={styles.summary}>
        <Text style={styles.summaryLabel}>Offre sélectionnée</Text>
        <Text style={styles.summaryName}>{offer.name}</Text>
        <Text style={styles.summaryMeta}>@{offer.creators?.username ?? 'créateur'} · {offer.duration_days} jours</Text>
        <Text testID="checkout-amount" style={styles.amount}>{formatXaf(offer.price_xaf)}</Text>
      </TabPanel>

      {payment ? (
        <View testID={`status-${state}`}>
          <TabPanel style={styles.statusCard}>
            <TabBadge label={paymentStateLabel(state)} tone={state === 'pending' ? 'warning' : state === 'succeeded' ? 'success' : 'danger'} />
            <Text style={styles.statusMessage}>{STATUS_MESSAGES[state]}</Text>
            {state === 'pending' ? <View style={styles.pendingRow}><Icon name="progress_activity" size={20} color={lightTab.ink} /><View style={styles.progressTrack}><View style={styles.progressFill} /></View></View> : null}
            <Text style={styles.reference}>Réf. {payment.provider_reference}</Text>
          </TabPanel>
          {state === 'succeeded' ? <View style={styles.actions}><TabButton label="Voir le reçu" icon="receipt_long" onPress={() => router.replace(`/receipt/${payment.payment_id}` as never)} /><TabButton label="Accéder aux contenus" icon="video_library" variant="secondary" onPress={() => router.replace('/(tabs)/subscriptions')} /></View> : null}
          {state !== 'pending' && state !== 'succeeded' ? <View style={styles.actions}><TabButton label="Réessayer" icon="restart_alt" onPress={retry} /><TabButton label="Retour" icon="arrow_back" variant="secondary" onPress={() => router.back()} /></View> : null}
        </View>
      ) : (
        <TabPanel style={styles.form}>
          <View style={styles.fieldGroup}><Text style={styles.label}>Opérateur Mobile Money</Text><View style={styles.operators}><TabChip label="Orange Money" active={operator === 'orange'} onPress={() => setOperator('orange')} /><TabChip label="MTN MoMo" active={operator === 'mtn'} onPress={() => setOperator('mtn')} /></View></View>
          <View style={styles.fieldGroup}><Text style={styles.label}>Numéro Mobile Money</Text><TabField value={phone} onChangeText={setPhone} placeholder="677 12 34 56" icon="phone_android" keyboardType="phone-pad" autoCapitalize="none" /><Text style={styles.hint}>9 chiffres commençant par 6</Text></View>
          {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
          <TabPanel style={styles.notice}><Icon name="sms" size={18} color={lightTab.ink} /><Text style={styles.noticeText}>Tu recevras une demande de confirmation sur ce numéro. L’abonnement s’active après confirmation du paiement.</Text></TabPanel>
          <TabButton label={`Payer ${formatXaf(offer.price_xaf)}`} icon="payments" loading={submitting} onPress={submit} />
        </TabPanel>
      )}
    </TabPage>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  stepItem: { alignItems: 'center', gap: 5 },
  stepDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: lightTab.soft, alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: lightTab.black },
  stepLine: { flex: 1, height: 1, backgroundColor: lightTab.line },
  stepLineOn: { backgroundColor: lightTab.black },
  stepLabel: { ...type.labelSm, color: lightTab.muted },
  stepLabelActive: { color: lightTab.ink },
  summary: { gap: 6 },
  summaryLabel: { ...type.labelMd, color: lightTab.muted },
  summaryName: { ...type.headlineSm, color: lightTab.ink },
  summaryMeta: { ...type.bodySm, color: lightTab.muted },
  amount: { ...type.metricMd, color: lightTab.ink, marginTop: 4 },
  form: { gap: 15 },
  fieldGroup: { gap: 7 },
  label: { ...type.labelMd, color: lightTab.body },
  operators: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { ...type.bodySm, color: lightTab.muted },
  error: { ...type.bodySm, color: lightTab.danger },
  notice: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: lightTab.soft, gap: 9, borderWidth: 0 },
  noticeText: { ...type.bodySm, color: lightTab.body, flex: 1 },
  statusCard: { gap: 13 },
  statusMessage: { ...type.bodyMd, color: lightTab.body },
  pendingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressTrack: { flex: 1, height: 7, borderRadius: 4, backgroundColor: lightTab.soft, overflow: 'hidden' },
  progressFill: { width: '48%', height: 7, backgroundColor: lightTab.black, borderRadius: 4 },
  reference: { ...type.labelSm, color: lightTab.muted },
  actions: { gap: 10 },
});
