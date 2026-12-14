import { colors, radius } from '@/theme';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export function ProgressBar({ value, variant = 'success' }: { value: number; variant?: 'success' | 'primary' }) {
  const pct = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  const fillColor = variant === 'success' ? colors.success : colors.primaryContainer;
  
  return (
    <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }} style={styles.track}>
      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: fillColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: radius.pill, // pill pour les extrémités arrondies
    backgroundColor: colors.cardHighest, // surface-container-highest (#353534)
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
});
