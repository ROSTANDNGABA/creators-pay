/**
 * MoneyText — montant + suffixe, chiffres tabulaires Inter.
 * Pattern maquettes : « 312 500 FCFA » — valeur blanche Inter 600, suffixe tertiary plus petit.
 */
import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { figureStyle, palette, type } from '../../theme';
import { formatXaf } from '../../lib/format';

export interface MoneyTextProps {
  amount: number;
  size?: 'lg' | 'md' | 'sm'; // metricLg 36 / metricMd 24 / metricSm 16
  color?: string;
  suffix?: 'FCFA' | 'XAF';
  compact?: boolean;
  hideSuffix?: boolean;
  style?: StyleProp<ViewStyle>;
}

const PRESETS = { lg: type.metricLg, md: type.metricMd, sm: type.metricSm } as const;

export function MoneyText({
  amount,
  size = 'md',
  color = palette.textPrimary,
  suffix = 'FCFA',
  compact = false,
  hideSuffix = false,
  style,
}: MoneyTextProps) {
  const formatted = formatXaf(amount, { suffix, compact, withSuffix: false });
  const nb = '\u202F';
  const valueText = hideSuffix ? formatted : `${formatted}${nb}${suffix}`;

  return (
    <View style={[styles.row, style as object]} accessibilityLabel={`${valueText}`}>
      <Text style={[PRESETS[size], figureStyle, { color }] as StyleProp<TextStyle>}>
        {hideSuffix ? formatted : formatted}
      </Text>
      {!hideSuffix && (
        <Text style={[size === 'lg' ? type.metricSm : type.labelMd, { color: palette.textTertiary }]}>
          {suffix}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
});
