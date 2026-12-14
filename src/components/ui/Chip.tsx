import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts, minTouch, radius, withAlpha } from '@/theme';

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.text, selected && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: minTouch, paddingHorizontal: 16, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  selected: { borderColor: colors.primary, backgroundColor: withAlpha(colors.primary, 0.18) },
  text: { color: colors.textMuted, fontFamily: fonts.uiMedium, fontSize: 14 },
});
