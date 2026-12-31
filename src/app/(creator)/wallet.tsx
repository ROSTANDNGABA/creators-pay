import React, { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { useToast } from '@/components/ui';
import { lightTab, TabBadge, TabButton, TabChip, TabEmpty, TabField, TabHeader, TabPage, TabPanel, TabSection, TabSkeleton } from '@/components/ui/LightUI';
import { useCreatorDashboard, useCreatorTransactions, useCreatorWithdrawals, useRequestWithdrawal } from '@/features/useWallet';
import { getCreatorWithdrawals } from '@/services/walletService';
import { useSessionStore } from '@/store/session';
import { type OperatorId } from '@/lib/constants';
import { formatXaf } from '@/lib/format';
import { formatDateTimeFr } from '@/lib/dates';
import { formatCmPhone, isValidCmPhone } from '@/utils/phone';
import { MIN_WITHDRAWAL_XAF, validateWithdrawal, withdrawalLabel, withdrawalTone } from '@/utils/withdrawal';
import type { Withdrawal } from '@/types/database';
import { figureStyle, type } from '@/theme';

const OPERATOR_TO_BACKEND: Partial<Record<OperatorId, 'orange_money' | 'mtn_momo'>> = { orange: 'orange_money', mtn: 'mtn_momo' };

export default function WalletScreen() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const creatorId = useSessionStore((state) => state.creator?.id);
  const dash = useCreatorDashboard();
  const withdrawals = useCreatorWithdrawals(creatorId);
  const transactions = useCreatorTransactions(creatorId);
  const withdrawal = useRequestWithdrawal();
  const [amount, setAmount] = useState('');
  const [operator, setOperator] = useState<OperatorId | null>(null);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Withdrawal | null>(null);
  const available = dash.data?.wallet.available_xaf ?? 0;

  function submitWithdrawal() {
    setError('');
    const backendOperator = operator ? OPERATOR_TO_BACKEND[operator] ?? null : null;
    const message = validateWithdrawal({ amount, operator: backendOperator, phone, available });
    if (message) { setError(message); return; }
    if (!backendOperator) return;
    withdrawal.mutate({ amountXaf: Number(amount), paymentMethod: backendOperator, accountReference: phone }, {
      onSuccess: async (result) => {
        if (!result.ok) { setError(result.error ?? 'Demande refusée.'); return; }
        setAmount('');
        setPhone('');
        setError('');
        await queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
        if (!creatorId) return;
        const fresh = await getCreatorWithdrawals(creatorId);
        setReceipt(fresh.find((item) => item.id === result.withdrawal_id) ?? null);
      },
      onError: () => toast.show("La demande n'a pas pu être envoyée. Réessaie.", 'danger'),
    });
  }

  if (dash.isLoading) return <TabPage><TabHeader title="Revenus et retraits" /><TabSkeleton height={126} /><TabSkeleton height={270} /></TabPage>;
  if (dash.error || !dash.data?.ok) return <TabPage><TabHeader title="Revenus et retraits" /><TabEmpty icon="account_balance_wallet" title="Revenus indisponibles" message={dash.data?.error ?? 'Vérifie ta connexion puis réessaie.'} action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void dash.refetch()} />} /></TabPage>;

  if (receipt) {
    return <TabPage><TabHeader title="Demande enregistrée" subtitle="Voici le récapitulatif de ton retrait." back={() => setReceipt(null)} /><TabPanel style={styles.receipt}><TabBadge label={receipt.status === 'pending' ? 'En attente' : withdrawalLabel(receipt.status)} tone={withdrawalTone(receipt.status)} /><Text style={styles.receiptAmount}>{formatXaf(receipt.amount_xaf)}</Text><Text style={styles.receiptLine}>{formatCmPhone(receipt.account_reference)}</Text><Text style={styles.receiptLine}>{formatDateTimeFr(receipt.created_at)}</Text><Text style={styles.reference}>Réf. {receipt.id.slice(0, 8).toUpperCase()}</Text></TabPanel><TabButton label="Partager le reçu" variant="secondary" icon="share" onPress={() => void Share.share({ message: `Retrait Creators Pay ${formatXaf(receipt.amount_xaf)} - réf. ${receipt.id.slice(0, 8).toUpperCase()}` }).catch(() => undefined)} /><TabButton label="Terminer" onPress={() => setReceipt(null)} /></TabPage>;
  }

  return (
    <TabPage>
      <TabHeader title="Revenus et retraits" subtitle="Consulte ton solde et reçois tes revenus." />
      <TabPanel style={styles.balance}><Text style={styles.label}>Solde disponible</Text><Text style={styles.balanceValue}>{formatXaf(available)}</Text><Text style={styles.hint}>Retrait minimum : {formatXaf(MIN_WITHDRAWAL_XAF)}</Text></TabPanel>

      <TabPanel style={styles.form}>
        <Text style={styles.sectionTitle}>Demander un retrait</Text>
        <View style={styles.fieldGroup}><Text style={styles.label}>Opérateur</Text><View style={styles.chips}><TabChip label="Orange Money" active={operator === 'orange'} onPress={() => setOperator('orange')} /><TabChip label="MTN MoMo" active={operator === 'mtn'} onPress={() => setOperator('mtn')} /></View></View>
        <View style={styles.fieldGroup}><Text style={styles.label}>Numéro Mobile Money</Text><TabField value={phone} onChangeText={setPhone} placeholder="6 77 12 34 56" icon="phone_android" keyboardType="phone-pad" />{phone.length > 0 && !isValidCmPhone(phone) ? <Text style={styles.error}>Numéro invalide.</Text> : null}</View>
        <View style={styles.fieldGroup}><Text style={styles.label}>Montant à retirer (FCFA)</Text><TabField value={amount} onChangeText={(value) => setAmount(value.replace(/\D/g, ''))} placeholder="0" icon="payments" keyboardType="number-pad" /></View>
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <View testID="withdraw-button"><TabButton label="Demander le retrait" icon="send_to_mobile" loading={withdrawal.isPending} onPress={submitWithdrawal} /></View>
      </TabPanel>

      <View style={styles.section}><TabSection title="Mes retraits" />{withdrawals.isLoading ? <View style={styles.list}><TabSkeleton height={86} /><TabSkeleton height={86} /></View> : withdrawals.error ? <TabEmpty icon="refresh" title="Retraits indisponibles" message="Vérifie ta connexion puis réessaie." action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void withdrawals.refetch()} />} /> : !withdrawals.data?.length ? <TabEmpty icon="account_balance_wallet" title="Aucun retrait" message="Tes demandes Mobile Money apparaîtront ici." /> : <View style={styles.list}>{withdrawals.data.map((item) => <TabPanel key={item.id} style={styles.historyCard}><View style={styles.withdrawalHead}><Text style={styles.historyAmount}>{formatXaf(item.amount_xaf)}</Text><TabBadge label={withdrawalLabel(item.status)} tone={withdrawalTone(item.status)} /></View><Text style={styles.hint}>{formatDateTimeFr(item.created_at)}</Text>{item.rejection_reason ? <Text style={styles.error}>{item.rejection_reason}</Text> : null}<TabButton label="Voir le reçu" variant="secondary" icon="receipt_long" onPress={() => setReceipt(item)} /></TabPanel>)}</View>}</View>

      <View style={styles.section}><TabSection title="Historique des mouvements" />{transactions.isLoading ? <TabSkeleton height={90} /> : transactions.error ? <TabEmpty icon="refresh" title="Mouvements indisponibles" message="Vérifie ta connexion puis réessaie." action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void transactions.refetch()} />} /> : !transactions.data?.length ? <TabEmpty icon="history" title="Aucun mouvement" /> : <TabPanel style={styles.transactions}>{transactions.data.map((transaction) => <View key={transaction.id} style={styles.txRow}><View style={styles.txCopy}><Text style={styles.txTitle} numberOfLines={1}>{transaction.description ?? transaction.transaction_type}</Text><Text style={styles.hint}>{formatDateTimeFr(transaction.created_at)}</Text></View><Text style={[type.metricSm, figureStyle, styles.txAmount, { color: transaction.amount_xaf >= 0 ? lightTab.success : lightTab.danger }]}>{transaction.amount_xaf >= 0 ? '+' : ''}{formatXaf(transaction.amount_xaf)}</Text></View>)}</TabPanel>}</View>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  balance: { padding: 20, gap: 8 },
  label: { ...type.labelMd, color: lightTab.body },
  balanceValue: { ...type.metricMd, color: lightTab.ink, fontSize: 30 },
  hint: { ...type.bodySm, color: lightTab.muted },
  form: { gap: 14 },
  sectionTitle: { ...type.headlineSm, color: lightTab.ink },
  fieldGroup: { gap: 7 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  error: { ...type.bodySm, color: lightTab.danger },
  section: { gap: 12 },
  list: { gap: 10 },
  historyCard: { gap: 9 },
  withdrawalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  historyAmount: { ...type.labelLg, color: lightTab.ink },
  receipt: { alignItems: 'center', paddingVertical: 24 },
  receiptAmount: { ...type.metricLg, color: lightTab.ink, textAlign: 'center' },
  receiptLine: { ...type.bodyMd, color: lightTab.body },
  reference: { ...type.labelSm, color: lightTab.muted },
  transactions: { gap: 0 },
  txRow: { minHeight: 62, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: lightTab.line },
  txCopy: { flex: 1, gap: 3 },
  txTitle: { ...type.labelMd, color: lightTab.ink },
  txAmount: { flexShrink: 0 },
});
