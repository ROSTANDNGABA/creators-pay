import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/theme';

export function ProgressBar({ value }: { value: number }) {
  const pct = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }} style={styles.track}>
      <View style={[styles.fill, { width: `${pct}%` }]} />
    </View>
  );
}
const styles = StyleSheet.create({
  track: { height: 8, borderRadius: radius.bar, backgroundColor: colors.well, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  fill: { height: '100%', backgroundColor: colors.primary },
});
