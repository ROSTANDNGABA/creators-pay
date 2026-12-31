/**
 * MetricCard — tuile KPI (dashboard financier, gestion masterclasses).
 * Maquettes : pastille d'icône en haut, label uppercase, valeur metric-md blanche,
 * badge delta vert/ambre (« +18,4% »), mini barre de progression au pied (desktop).
 */
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { alpha, palette, type, figureStyle } from '../../theme';
import { Icon } from './Icon';

export interface MetricCardProps {
  label: string; // ex: "Revenus totaux"
  value: string; // pré-formaté (montant, compteur…)
  icon: string; // nom Stitch
  tone?: 'primary' | 'success' | 'warning'; // pastille
  delta?: number; // % ; positif = vert, négatif = ambre
  hint?: string; // ex: "Aujourd'hui", "+84 nouveaux"
  isMoney?: boolean; // ajoute tabular + suffixe FCFA si la valeur est un montant nu
  style?: ViewStyle;
}

export function MetricCard({
  label,
  value,
  icon,
  tone = 'primary',
  delta,
  hint,
  isMoney = false,
  style,
}: MetricCardProps) {
  const tint = tone === 'success' ? alpha.success15 : tone === 'warning' ? alpha.warning12 : alpha.primary12;
  const fg = tone === 'success' ? palette.success : tone === 'warning' ? palette.warning : palette.primary;

  const shownValue = isMoney && !value.includes('FCFA') ? `${value} FCFA` : value;

  return (
    <View style={[styles.card, style as object]} accessibilityLabel={`${label} : ${shownValue}`}>
      <View style={[styles.pill, { backgroundColor: tint }]}>
        <Icon name={icon} size={17} color={fg} />
      </View>
      <Text style={[type.labelSm, styles.label]} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
      <View style={styles.valueRow}>
        <Text style={[type.metricMd, figureStyle, { color: palette.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
          {shownValue}
        </Text>
        {typeof delta === 'number' ? (
          <Text
            style={[
              type.labelSm,
              { color: delta >= 0 ? palette.success : palette.warning },
            ]}
          >
            {delta >= 0 ? '+' : ''}
            {delta.toString().replace('.', ',')}%
          </Text>
        ) : null}
      </View>
      {hint ? (
        <Text style={[type.bodySm, { color: palette.textTertiary }]} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surfaceContainer,
    borderRadius: 16,
    padding: 14,
    flex: 1,
    gap: 6,
  },
  pill: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    alignSelf: 'flex-start',
  },
  label: { color: palette.textTertiary },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
});
