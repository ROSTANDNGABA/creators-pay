import { colors, radius, typography } from '@/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export type BarDatum = { label: string; value: number };

/** Histogramme « Obsidian Kinetic » : dégradé vertical violet, barre pic en vert. */
export function BarChart({
  data,
  height = 120,
  title,
  highlightPeak = true,
}: {
  data: BarDatum[];
  height?: number;
  title?: string;
  highlightPeak?: boolean;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);
  const hasPositive = data.some((d) => d.value > 0);
  const barWidth = 100 / data.length - 2; // largeur en %

  return (
    <View accessibilityLabel={`${title ?? 'Histogramme'} : total ${total}`}>
      {title ? <Text style={[typography.labelMd, { marginBottom: 8 }]}>{title}</Text> : null}
      <View style={{ height }}>
        <Svg width="100%" height={height}>
          <Defs>
            <LinearGradient id="violetGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.primaryContainer} stopOpacity="1" />
              <Stop offset="1" stopColor={colors.primaryContainer} stopOpacity="0.2" />
            </LinearGradient>
          </Defs>
          {data.map((d, i) => {
            const isPeak = highlightPeak && hasPositive && d.value === max;
            const barHeight = Math.max((d.value / max) * height, d.value > 0 ? 4 : 2);
            const x = (100 / data.length) * i + 1; // position en %
            const fill = isPeak ? colors.success : 'url(#violetGradient)';
            
            return (
              <Rect
                key={`${d.label}-${i}`}
                x={`${x}%`}
                y={height - barHeight}
                width={`${barWidth}%`}
                height={barHeight}
                fill={fill}
                rx={radius.sm / 2} // rayons top arrondis
                ry={radius.sm / 2}
                opacity={d.value > 0 ? 1 : 0.25}
              />
            );
          })}
        </Svg>
      </View>
      {data.length > 1 ? (
        <View style={styles.axis}>
          <Text style={styles.tick}>{data[0].label}</Text>
          <Text style={styles.tick}>{data[data.length - 1].label}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  tick: { color: colors.outline, fontSize: 11, lineHeight: 14 }, // outline (#938ea1)
});
