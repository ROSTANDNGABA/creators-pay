/**
 * design-demo — vitrine du design system Obsidian Kinetic (Chantier 0).
 * À MONTER UNIQUEMENT EN DEV : if (__DEV__) dans _layout racine.
 * Permet de valider visuellement le socle avant de refondre les écrans.
 */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Avatar,
  Badge,
  BarChart,
  BottomSheet,
  Button,
  Card,
  Chip,
  DonutChart,
  DurationBadge,
  EmptyState,
  Input,
  MenuRow,
  MetricCard,
  Modal,
  MoneyText,
  OperatorPicker,
  ProgressBar,
  Screen,
  SectionHeader,
  SegmentedTabs,
  Skeleton,
  Switch,
  useToast,
} from '../../components/ui';
import { palette, type } from '../../theme';
import { CATEGORIES } from '../../lib/constants';
import { formatXaf } from '../../lib/format';

type OperatorId = 'wave' | 'orange' | 'mtn' | 'moov';

export default function DesignDemo() {
  const [tab, setTab] = useState(1);
  const [chipActive, setChipActive] = useState(0);
  const [operator, setOperator] = useState<OperatorId>('orange');
  const [email, setEmail] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toggles, setToggles] = useState({ tips: true, drm: true, whatsapp: false });
  const [pending, setPending] = useState(false);
  const toast = useToast();

  // Vitrine DEV uniquement — invisible en build production.
  if (!__DEV__) return null;

  return (
    <Screen>
      <SectionHeader title="Design System — Obsidian Kinetic" />
      <Text style={[type.bodySm, { color: palette.textTertiary }]}>
        Socle Chantier 0 · fidèle aux maquettes Stitch · à monter uniquement en DEV
      </Text>

      {/* ── Boutons ── */}
      <SectionHeader title="Boutons" />
      <View style={styles.col}>
        <Button label="Confirmer et Payer 2 500 FCFA" icon="bolt" full onPress={() => toast.show('Paiement initié', 'success')} />
        <Button label="S'abonner avec Mobile Money" variant="secondary" icon="account_balance_wallet" full />
        <Button label="Supprimer définitivement" variant="destructive" icon="delete" full />
        <Button label="Enregistrer comme brouillon" variant="ghost" icon="save" />
        <Button
          label={pending ? 'Envoi de l\'invite USSD...' : 'Confirmer et Payer 2 500 FCFA'}
          icon={pending ? undefined : 'bolt'}
          loading={pending}
          onPress={() => {
            setPending(true);
            setTimeout(() => {
              setPending(false);
              toast.show('Invite envoyée sur votre mobile');
            }, 1600);
          }}
          full
        />
      </View>

      {/* ── Badges & chips ── */}
      <SectionHeader title="Badges & Statuts" />
      <View style={styles.rowWrap}>
        <Badge label="Confirmé" tone="success" dot />
        <Badge label="En attente" tone="warning" dot />
        <Badge label="Échoué" tone="danger" dot />
        <Badge label="PRO" tone="primarySolid" />
        <Badge label="LE PLUS POPULAIRE" tone="primarySolid" />
        <Badge label="Inclus VIP" tone="primary" icon="workspace_premium" />
        <Badge label="Gratuit" tone="successSolid" />
        <DurationBadge label="42:15" />
        <Badge label="124 vidéos" tone="neutral" uppercase={false} />
      </View>

      <SectionHeader title="Chips (filtres)" />
      <View style={styles.rowWrap}>
        {CATEGORIES.slice(0, 6).map((c, i) => (
          <Chip key={c.label} label={c.label} icon={c.icon} active={i === chipActive} onPress={() => setChipActive(i)} />
        ))}
      </View>

      {/* ── Inputs ── */}
      <SectionHeader title="Champs" />
      <Input value={email} onChangeText={setEmail} placeholder="alex.kouame@gmail.com" icon="alternate_email" keyboardType="email-address" autoCapitalize="none" />
      <Input value="07 84 92 10 33" onChangeText={() => undefined} placeholder="Numéro Mobile Money" icon="phone_iphone" keyboardType="phone-pad" metric />
      <Input value="150 000" onChangeText={() => undefined} placeholder="Montant" icon="payments" keyboardType="numeric" metric />

      {/* ── Tabs segmentées ── */}
      <SectionHeader title="Tabs segmentées" />
      <SegmentedTabs
        items={[{ label: '7J' }, { label: '30J' }, { label: '6M' }, { label: '1A' }]}
        activeIndex={tab}
        onChange={setTab}
      />
      <SegmentedTabs
        items={[
          { label: 'Description' },
          { label: 'Ressources', count: 2 },
          { label: 'Commentaires', count: 18 },
        ]}
        activeIndex={0}
        onChange={() => undefined}
      />

      {/* ── Sélecteur Mobile Money ── */}
      <SectionHeader title="Sélecteur Mobile Money" />
      <OperatorPicker selected={operator} onSelect={setOperator} />

      {/* ── Métriques ── */}
      <SectionHeader title="KPI" accent={palette.success} />
      <View style={styles.grid2}>
        <MetricCard label="Revenus totaux" value={formatXaf(1845000, { compact: true })} icon="monitoring" delta={18.4} />
        <MetricCard label="Revenus du mois" value={formatXaf(485000, { compact: true })} icon="calendar_month" tone="success" delta={12.1} />
        <MetricCard label="Revenus du jour" value={formatXaf(42500, { compact: true })} icon="bolt" tone="warning" hint="Aujourd'hui" />
        <MetricCard label="Abonnés actifs" value="1 248" icon="group" tone="primary" hint="+84 nouveaux" />
      </View>

      <Card level="default" padding={20} glow="primary">
        <Text style={[type.labelSm, { color: palette.textTertiary }]}>SOLDE DISPONIBLE</Text>
        <MoneyText amount={312500} size="lg" />
        <View style={{ height: 8 }} />
        <Button label="Demander un retrait" icon="account_balance_wallet" full />
      </Card>

      {/* ── Graphiques ── */}
      <SectionHeader title="Graphiques" />
      <Card>
        <Text style={[type.labelLg, { color: palette.textPrimary, marginBottom: 12 }]}>Évolution des revenus</Text>
        <BarChart
          values={[52, 68, 44, 82, 96, 74, 118]}
          labels={['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']}
          peakIndex={6}
        />
      </Card>
      <Card>
        <Text style={[type.labelLg, { color: palette.textPrimary, marginBottom: 12 }]}>Répartition des revenus</Text>
        <DonutChart
          segments={[
            { label: 'Pass Annuel Pro', value: 58, color: palette.primaryContainer },
            { label: 'Pass Mensuel Supporter', value: 32, color: palette.success },
            { label: "Contenus à l'unité", value: 10, color: palette.warning },
          ]}
        />
      </Card>

      {/* ── Avatars ── */}
      <SectionHeader title="Avatars" />
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <Avatar size={32} presence />
        <Avatar size={44} initials="YD" verified />
        <Avatar size={80} initials="AK" />
      </View>

      {/* ── Menu rows + switch ── */}
      <SectionHeader title="Réglages" />
      <Card padding={4}>
        <MenuRow icon="favorite" label="Pourboires en direct" sub="Paliers : 1 000 / 2 500 / 5 000 FCFA" trailing={<Switch value={toggles.tips} onValueChange={(v) => setToggles((s) => ({ ...s, tips: v }))} />} />
        <MenuRow icon="shield_locked" label="Protection Anti-Rip™" sub="Filigrane dynamique & blocage des captures" tone="primary" trailing={<Switch value={toggles.drm} onValueChange={(v) => setToggles((s) => ({ ...s, drm: v }))} />} />
        <MenuRow icon="sms" label="Alertes WhatsApp & SMS" trailing={<Switch value={toggles.whatsapp} onValueChange={(v) => setToggles((s) => ({ ...s, whatsapp: v }))} />} />
        <MenuRow icon="logout" label="Se déconnecter de Creators Pay" danger tone="danger" />
      </Card>

      {/* ── Progress / skeleton ── */}
      <SectionHeader title="Progression & Chargement" />
      <ProgressBar percent={84} />
      <ProgressBar percent={65} tone="primary" />
      <Skeleton height={20} />
      <Skeleton height={84} />

      {/* ── Overlays ── */}
      <SectionHeader title="Overlays" />
      <Button label="Ouvrir le modal (validation)" variant="secondary" full onPress={() => setModalOpen(true)} />
      <Button label="Ouvrir le bottom-sheet (filtres)" variant="secondary" full onPress={() => setSheetOpen(true)} />
      <Button label="Toast succès" variant="secondary" full onPress={() => toast.show('Demande de retrait initialisée')} />
      <Button label="Toast alerte" variant="secondary" full onPress={() => toast.show('Solde insuffisant', 'warning')} />

      {/* ── Empty state ── */}
      <SectionHeader title="État vide" />
      <EmptyState
        icon="video_library"
        title="Aucune masterclass"
        message="Publiez votre première vidéo YouTube pour commencer à monétiser."
        action={{ label: 'Publier une masterclass', icon: 'rocket_launch' }}
      />

      <Modal visible={modalOpen} onClose={() => setModalOpen(false)} title="Valider la publication" icon="check_circle">
        <Text style={[type.bodyMd, { color: palette.textSecondary, marginBottom: 16 }]}>
          Confirmez-vous la mise en ligne de « Masterclass : Dominer les algorithmes YouTube » ?
        </Text>
        <View style={{ gap: 10 }}>
          <Button label="Approuver & Publier" icon="check_circle" full onPress={() => setModalOpen(false)} />
          <Button label="Annuler" variant="secondary" full onPress={() => setModalOpen(false)} />
        </View>
      </Modal>

      <BottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title="Filtres">
        <Text style={[type.labelLg, { color: palette.textPrimary }]}>Trier par</Text>
        <SegmentedTabs items={[{ label: 'Pertinence' }, { label: 'Mieux notés' }, { label: 'Plus récents' }]} activeIndex={0} onChange={() => undefined} />
        <Text style={[type.labelLg, { color: palette.textPrimary }]}>Catégories</Text>
        <View style={styles.rowWrap}>
          {CATEGORIES.map((c, i) => (
            <Chip key={c.label} label={c.label} icon={c.icon} active={i === 0} onPress={() => undefined} />
          ))}
        </View>
        <Button label="Appliquer (42 résultats)" icon="tune" full onPress={() => setSheetOpen(false)} />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  col: { gap: 10 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
