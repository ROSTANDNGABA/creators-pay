/**
 * ProgressBar — piste claire avec remplissage vert de marque.
 * Maquettes : complétion 84%, répartition VIP 65%, santé trésorerie.
 */
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { palette } from '../../theme';

export interface ProgressBarProps {
  percent: number; // 0-100
  tone?: 'success' | 'primary' | 'warning';
  height?: number;
  style?: ViewStyle;
}

export function ProgressBar({ percent, tone = 'success', height = 8, style }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, percent));
  const color =
    tone === 'primary' ? palette.primaryContainer
    : tone === 'warning' ? palette.warning
    : palette.success;

  return (
    <View style={[styles.track, { height }, style as object]} accessibilityRole="progressbar" accessibilityLabel={`${clamped}%`}>
      <View
        style={[
          styles.fill,
          { width: `${clamped}%`, backgroundColor: color, borderRadius: height / 2 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: 9999, backgroundColor: palette.chartTrack, overflow: 'hidden', alignSelf: 'stretch' },
  fill: { height: '100%', shadowColor: palette.success, shadowOpacity: 0.3, shadowRadius: 4 },
});
