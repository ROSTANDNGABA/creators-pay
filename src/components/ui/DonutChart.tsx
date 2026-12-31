/**
 * DonutChart — « Répartition des revenus » (dashboard créateur).
 * Maquette : SVG r=38 stroke-12, track #2A2A2A, segments violet/vert/ambre,
 * légende dots avec pourcentages, total au centre.
 */
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { palette, type } from '../../theme';

export interface DonutSegment {
  label: string;
  value: number; // %
  color: string;
}

export interface DonutChartProps {
  segments: DonutSegment[];
  centerLabel?: string; // ex: "Total"
  centerValue?: string; // ex: "100%"
  size?: number;
  strokeWidth?: number;
  style?: ViewStyle;
}

export function DonutChart({
  segments,
  centerLabel = 'Total',
  centerValue = '100%',
  size = 160,
  strokeWidth = 12,
  style,
}: DonutChartProps) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  const cy = size / 2;

  const arcs = segments.map((s, index) => {
    const len = (s.value / 100) * c;
    const previousLength = segments
      .slice(0, index)
      .reduce((total, segment) => total + (segment.value / 100) * c, 0);
    return {
      color: s.color,
      dash: [len, c - len] as [number, number],
      rotation: (previousLength / c) * 360 - 90,
    };
  });

  return (
    <View style={[styles.wrap, style as object]}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Circle
            cx={cx}
            cy={cy}
            r={r}
            stroke={palette.chartTrack}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {arcs.map((a, i) => (
            <Circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              stroke={a.color}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={a.dash}
              strokeLinecap="round"
              rotation={a.rotation}
              origin={`${cx}, ${cy}`}
            />
          ))}
        </Svg>
        <View style={styles.center}>
          <Text style={[type.labelSm, { color: palette.textTertiary }]}>{centerLabel.toUpperCase()}</Text>
          <Text style={[type.metricMd, { color: palette.textPrimary }]}>{centerValue}</Text>
        </View>
      </View>
      <View style={styles.legend}>
        {segments.map((s) => (
          <View key={s.label} style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <Text style={[type.labelMd, { color: palette.textSecondary, flex: 1 }]} numberOfLines={1}>
              {s.label}
            </Text>
            <Text style={[type.labelMd, { color: palette.textPrimary }]}>{s.value}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 16 },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: { alignSelf: 'stretch', gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
