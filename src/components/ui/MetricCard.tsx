import { colors, fonts } from '@/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from './Card';

type MetricSize = 'sm' | 'md' | 'lg';
type MetricTone = 'success' | 'failure' | 'default';

export function MetricCard({
  label,
  value,
  size = 'md',
  delta,
  tone = 'default',
}: {
  label: string;
  value: string;
  size?: MetricSize;
  delta?: string;
  tone?: MetricTone;
}) {
  const valueColor = tone === 'success' ? colors.success : tone === 'failure' ? colors.failure : colors.text;
  const deltaColor = tone === 'success' ? colors.success : tone === 'failure' ? colors.failure : colors.textMuted;
  const arrow = tone === 'success' ? '↑' : tone === 'failure' ? '↓' : null;

  const metricStyle =
    size === 'lg'
      ? styles.metricLg
      : size === 'sm'
        ? styles.metricSm
        : styles.metricMd;

  return (
    <Card style={styles.card} accessibilityLabel={`${label} : ${value}${delta ? `, ${delta}` : ''}`}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Text style={[metricStyle, { color: valueColor }]}>{value}</Text>
        {delta && (
          <View style={styles.deltaPill}>
            {arrow && <Text style={[styles.arrow, { color: deltaColor }]}>{arrow}</Text>}
            <Text style={[styles.deltaText, { color: deltaColor }]}>{delta}</Text>
          </View>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 140, gap: 8 },
  label: {
    fontFamily: fonts.uiMedium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metricLg: {
    fontFamily: fonts.uiSemi,
    fontSize: 36,
    lineHeight: 44,
    letterSpacing: -1.08, // -0.03em × 36px
    fontVariant: ['tabular-nums'],
  },
  metricMd: {
    fontFamily: fonts.uiSemi,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.48, // -0.02em × 24px
    fontVariant: ['tabular-nums'],
  },
  metricSm: {
    fontFamily: fonts.uiMedium,
    fontSize: 16,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
  deltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 9999,
    backgroundColor: colors.cardHigh,
  },
  arrow: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  deltaText: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    lineHeight: 16,
  },
});
