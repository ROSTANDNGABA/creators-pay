import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Share, Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Input, MobileMoneySelector, Screen, Skeleton, type Operator } from '@/components/ui';
import { useSessionStore } from '@/store/session';
import { getCreatorDashboard, getCreatorTransactions, getCreatorWithdrawals, requestWithdrawal } from '@/services/walletService';
import { colors, figureStyle, typography } from '@/theme';
import type { Withdrawal } from '@/types/database';
import { formatDateTimeFr, formatXaf } from '@/utils/format';
import { isValidCmPhone } from '@/utils/phone';
import { validateWithdrawal, withdrawalTone, withdrawalLabel } from '@/utils/withdrawal';

export default function WalletScreen() {
  const creatorId = useSessionStore((s) => s.creator?.id);
  const qc = useQueryClient();
  const dash = useQuery({ queryKey: ['creator-dashboard'], queryFn: getCreatorDashboard });
  const tx = useQuery({ queryKey: ['transactions', creatorId], queryFn: () => getCreatorTransactions(creatorId!), enabled: !!creatorId });
  const wds = useQuery({ queryKey: ['withdrawals', creatorId], queryFn: () => getCreatorWithdrawals(creatorId!), enabled: !!creatorId });

  const [amount, setAmount] = useState('');
  const [operator, setOperator] = useState<Operator | null>(null);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Withdrawal | null>(null);

  const available = dash.data?.wallet.available_xaf ?? 0;
  const m = useMutation({
    mutationFn: () => requestWithdrawal({ amount_xaf: Number(amount), payment_method: operator!, account_reference: phone }),
    onSuccess: async (res) => {
      if (!res.ok) return setError(res.error ?? 'Demande refusée.');
      setAmount(''); setPhone(''); setError('');
      await Promise.all([qc.invalidateQueries({ queryKey: ['creator-dashboard'] }), qc.invalidateQueries({ queryKey: ['withdrawals'] }), qc.invalidateQueries({ queryKey: ['transactions'] })]);
      const fresh = await getCreatorWithdrawals(creatorId!);
      setReceipt(fresh.find((w) => w.id === res.withdrawal_id) ?? null);
    },
    onError: () => setError('La demande n’a pas pu être envoyée. Réessayez.'),
  });

  function submit() {
    const v = validateWithdrawal({ amount, operator, phone, available });
    if (v) return setError(v);
    setError('');
    m.mutate();
  }

  if (dash.isLoading) return <Screen><Skeleton height={100} radius={24} /></Screen>;

  if (receipt) {
    return (
      <Screen>
        <Card style={{ gap: 10 }} testID="withdrawal-receipt">
          <Badge label="Demande enregistrée" tone="pending" />
          <Text style={[figureStyle, { color: colors.text, fontSize: 30 }]}>{formatXaf(receipt.amount_xaf)}</Text>
          <Text style={typography.muted}>Numéro : {receipt.account_reference}</Text>
          <Text style={typography.muted}>{formatDateTimeFr(receipt.created_at)}</Text>
          <Text style={typography.label}>Réf. {receipt.id.slice(0, 8).toUpperCase()}</Text>
        </Card>
        <Button label="Partager" variant="secondary" onPress={() => void Share.share({ message: `Retrait Creators Pay ${formatXaf(receipt.amount_xaf)} - réf. ${receipt.id.slice(0, 8).toUpperCase()}` })} />
        <Button label="Terminer" onPress={() => setReceipt(null)} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Card style={{ gap: 4 }}>
        <Text style={typography.label}>Solde disponible</Text>
        <Text style={[typography.h1, { color: colors.success }]}>{formatXaf(available)}</Text>
        <Text style={typography.muted}>Retrait minimum : 1&nbsp;000 XAF</Text>
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={typography.h3}>Demander un retrait</Text>
        <MobileMoneySelector value={operator} onChange={setOperator} />
        <Input label="Numéro de réception" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={phone && !isValidCmPhone(phone) ? 'Numéro invalide.' : undefined} />
        <Input label="Montant (XAF)" value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, ''))} keyboardType="number-pad" />
        {error ? <Text accessibilityRole="alert" style={[typography.muted, { color: colors.failure }]}>{error}</Text> : null}
        <Button label="Demander le retrait" onPress={submit} loading={m.isPending} testID="withdraw-button" />
      </Card>

      <Text style={typography.h3}>Mes retraits</Text>
      {wds.data?.length === 0 ? <EmptyState title="Aucun retrait" /> : null}
      {wds.data?.map((w) => (
        <Card key={w.id} onPress={() => setReceipt(w)} accessibilityLabel={`Retrait ${formatXaf(w.amount_xaf)}`} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[figureStyle, { color: colors.text }]}>{formatXaf(w.amount_xaf)}</Text>
            <Badge label={withdrawalLabel(w.status)} tone={withdrawalTone(w.status)} />
          </View>
          <Text style={typography.muted}>{formatDateTimeFr(w.created_at)}</Text>
          {w.rejection_reason ? <Text style={[typography.muted, { color: colors.failure }]}>{w.rejection_reason}</Text> : null}
        </Card>
      ))}

      <Text style={typography.h3}>Historique des mouvements</Text>
      {tx.data?.map((t) => (
        <View key={t.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={typography.body}>{t.description ?? t.transaction_type}</Text>
            <Text style={typography.label}>{formatDateTimeFr(t.created_at)}</Text>
          </View>
          <Text style={[figureStyle, { color: t.amount_xaf >= 0 ? colors.success : colors.textMuted }]}>{t.amount_xaf >= 0 ? '+' : ''}{formatXaf(t.amount_xaf)}</Text>
        </View>
      ))}
    </Screen>
  );
}
