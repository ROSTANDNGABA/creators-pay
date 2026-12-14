import { colors, fonts, radius } from '@/theme';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.text, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 6, // px-4 py-1.5 de la maquette
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.card, // surface-container (inactif)
  },
  selected: {
    backgroundColor: colors.primaryContainer, // bg-primary-container (actif)
  },
  text: {
    color: colors.textMuted, // on-surface-variant (inactif)
    fontFamily: fonts.uiMedium,
    fontSize: 12, // label-md
    lineHeight: 16,
  },
  selectedText: {
    color: colors.onPrimaryContainer, // on-primary-container (actif)
  },
});
