/**
 * BarChart — histogramme 7 jours « Évolution des revenus ».
 * Maquette dashboard créateur : colonnes 24px radius 6, gradient violet
 * (#7657F6 → alpha 0.2), PIC en vert ; axes hairline + labels jours.
 */
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { alpha, palette, type, figureStyle } from '../../theme';
import { formatXaf } from '../../lib/format';

export interface BarChartProps {
  values: number[]; // 7 valeurs
  labels: string[]; // Lun…Dim
  peakIndex?: number; // barre en vert (pic)
  height?: number;
  style?: ViewStyle;
}

export function BarChart({ values, labels, peakIndex, height = 130, style }: BarChartProps) {
  const max = Math.max(...values, 1);
  const gridLines = [0.25, 0.5, 0.75, 1];
  const peaks = [formatXaf(Math.round(max * 0.25), { compact: true }), formatXaf(Math.round(max * 0.5), { compact: true }), formatXaf(max, { compact: true })];

  return (
    <View style={[styles.wrap, style as object]}>
      <View style={styles.chartArea}>
        {gridLines.map((g) => (
          <View key={g} style={[styles.grid, { bottom: `${g * 100}%` }]} />
        ))}
        <View style={[styles.bars, { height }]}>
          {values.map((v, i) => {
            const isPeak = i === peakIndex;
            const h = `${Math.max((v / max) * 100, 4)}%`;
            return (
              <View key={i} style={styles.barCol}>
                <View
                  style={[
                    styles.bar,
                    { height: h, backgroundColor: isPeak ? palette.success : palette.primaryContainer },
                  ]}
                />
                {isPeak ? <View style={[styles.barGlow, { backgroundColor: alpha.success15 }]} /> : null}
              </View>
            );
          })}
        </View>
      </View>
      <View style={styles.axisRow}>
        {labels.map((l) => (
          <Text key={l} style={[type.labelSm, styles.axisLabel]}>
            {l}
          </Text>
        ))}
      </View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.primaryContainer }]} />
          <Text style={[type.bodySm, { color: palette.textTertiary }]}>Revenus</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.success }]} />
          <Text style={[type.bodySm, { color: palette.textTertiary }]}>Pic</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Text style={[type.bodySm, figureStyle, { color: palette.textTertiary }]}>
          Max {peaks[2]}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: 8 },
  chartArea: { position: 'relative' },
  grid: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: palette.surfaceContainerHigh,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  barCol: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  bar: { width: 24, maxWidth: 32, borderRadius: 6, opacity: 0.95 },
  barGlow: { position: 'absolute', bottom: 0, width: 40, height: 40, borderRadius: 20, opacity: 0.35, zIndex: -1 },
  axisRow: { flexDirection: 'row' },
  axisLabel: { flex: 1, textAlign: 'center', color: palette.textTertiary },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
});
