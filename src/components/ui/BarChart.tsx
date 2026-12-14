import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, typography, withAlpha } from '@/theme';

export type BarDatum = { label: string; value: number };

/** Histogramme « Obsidian Kinetic » : barres violettes et barre pic en vert succès. */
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

  return (
    <View accessibilityLabel={`${title ?? 'Histogramme'} : total ${total}`}>
      {title ? <Text style={[typography.label, { marginBottom: 8 }]}>{title}</Text> : null}
      <View style={[styles.row, { height }]}>
        {data.map((d, i) => {
          const isPeak = highlightPeak && hasPositive && d.value === max;
          const barColor = isPeak ? colors.success : d.value > 0 ? colors.primary : withAlpha(colors.primary, 0.25);
          return (
            <View key={`${d.label}-${i}`} style={styles.col}>
              <View
                testID="bar"
                style={[
                  styles.bar,
                  {
                    height: Math.max((d.value / max) * height, d.value > 0 ? 4 : 2),
                    backgroundColor: barColor,
                    opacity: d.value > 0 ? 1 : 0.25,
                  },
                ]}
              />
            </View>
          );
        })}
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
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  col: { flex: 1, justifyContent: 'flex-end' },
  bar: {
    borderTopLeftRadius: radius.bar / 2,
    borderTopRightRadius: radius.bar / 2,
  },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  tick: { color: colors.textFaint, fontSize: 11 },
});
