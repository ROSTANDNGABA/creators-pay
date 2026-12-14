import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, minTouch, radius, spacing } from '@/theme';

export type PeriodOption = '7J' | '30J' | '6M' | '1A';

const PERIODS: PeriodOption[] = ['7J', '30J', '6M', '1A'];

export function PeriodSelector({
  value,
  onChange,
}: {
  value: PeriodOption;
  onChange: (period: PeriodOption) => void;
}) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {PERIODS.map((p) => {
        const selected = value === p;
        return (
          <Pressable
            key={p}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`Période ${p}`}
            onPress={() => onChange(p)}
            style={({ pressed }) => [
              styles.pill,
              selected && styles.selected,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={[styles.text, selected && styles.selectedText]}>{p}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: colors.well,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 4,
    alignSelf: 'flex-start',
  },
  pill: {
    minHeight: minTouch - 8,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.primary,
  },
  text: {
    fontFamily: fonts.uiSemi,
    fontSize: 13,
    color: colors.textMuted,
  },
  selectedText: {
    color: colors.onPrimary,
  },
});
