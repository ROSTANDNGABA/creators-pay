import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors, figureStyle, typography } from '@/theme';
import { Card } from './Card';

export function MetricCard({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'success' | 'failure' | 'default' }) {
  const color = tone === 'success' ? colors.success : tone === 'failure' ? colors.failure : colors.text;
  return (
    <Card style={styles.card} accessibilityLabel={`${label} : ${value}`}>
      <Text style={typography.label}>{label}</Text>
      <Text style={[styles.value, { color }]}>{value}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 140, gap: 4 },
  value: { ...figureStyle, fontSize: 22, lineHeight: 28 },
  hint: { color: colors.textFaint, fontSize: 12 },
});
