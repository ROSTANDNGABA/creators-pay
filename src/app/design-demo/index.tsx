import React, { useState } from 'react';
import { Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  BarChart,
  Button,
  Card,
  Chip,
  CircularGauge,
  EmptyState,
  Input,
  MetricCard,
  MobileMoneySelector,
  PaymentSteps,
  PeriodSelector,
  ProgressBar,
  Screen,
  Skeleton,
  SubscriptionCard,
  Toast,
  TransactionRow,
  type Operator,
  type PeriodOption,
} from '@/components/ui';
import { colors, typography } from '@/theme';

// Écran de démonstration de la bibliothèque Obsidian Kinetic (référence visuelle et tests).
export default function DesignDemo() {
  const [op, setOp] = useState<Operator | null>('mtn_momo');
  const [chip, setChip] = useState(true);
  const [period, setPeriod] = useState<PeriodOption>('30J');

  return (
    <Screen>
      <AppHeader unreadCount={2} initials="RN" />
      <Text style={typography.displayMd}>Obsidian Kinetic</Text>
      <Text style={[typography.bodyMd, { color: colors.primaryText }]}>
        Aperçu des jetons, états et primitives conformes WCAG AA
      </Text>

      <PaymentSteps currentStep={2} />

      <View style={{ gap: 10 }}>
        <Button label="Bouton principal" />
        <Button label="Secondaire" variant="secondary" />
        <Button label="Destructif" variant="destructive" />
        <Button label="Chargement" loading />
        <Button label="Désactivé" disabled />
      </View>

      <Input label="Champ pilule" placeholder="Saisir…" />
      <Input label="Champ en erreur" placeholder="Erreur" error="Champ invalide" />
      <Input label="Zone de texte" multiline placeholder="Description" />

      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Badge label="Succès" tone="success" />
        <Badge label="En attente" tone="pending" />
        <Badge label="Échec" tone="failure" />
        <Badge label="Primaire" tone="primary" />
        <Badge label="Neutre" />
      </View>

      <PeriodSelector value={period} onChange={setPeriod} />

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Chip actif" selected={chip} onPress={() => setChip(!chip)} />
        <Chip label="Autre" />
      </View>

      <MobileMoneySelector value={op} onChange={setOp} />

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <MetricCard label="Revenu net" value="4 250 XAF" tone="success" />
        <MetricCard label="Commission" value="750 XAF" tone="failure" />
      </View>

      <TransactionRow
        title="Abonnement Pass Mensuel"
        subtitle="Orange Money · 14 déc."
        amountFormatted="+2 500 XAF"
        positive
        statusLabel="Confirmé"
        tone="success"
      />

      <SubscriptionCard
        creatorName="@yvandigital"
        offerName="Pass Mensuel"
        priceFormatted="2 500 XAF"
        expiresLabel="Expire le 14 janv."
        statusLabel="Actif"
        tone="success"
      />

      <Card>
        <ProgressBar value={0.6} />
      </Card>
      <CircularGauge value={0.72} />
      <Card>
        <BarChart
          title="Évolution des revenus"
          data={[
            { label: 'Lun', value: 3 },
            { label: 'Mar', value: 5 },
            { label: 'Mer', value: 2 },
            { label: 'Jeu', value: 8 },
            { label: 'Ven', value: 6 },
            { label: 'Sam', value: 9 },
            { label: 'Dim', value: 4 },
          ]}
        />
      </Card>
      <Skeleton height={40} />
      <EmptyState title="État vide" message="Message explicatif." />
      <Toast message="Paiement confirmé" tone="success" />
    </Screen>
  );
}
