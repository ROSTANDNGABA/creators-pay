/**
 * Chip — filtre pill (catégories, statuts avec compteurs).
 * Maquettes : inactif = surfaceHighest + texte tertiary ; actif = violet plein.
 */
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, ViewStyle } from 'react-native';
import { minTouch, palette, type } from '../../theme';
import { Icon } from './Icon';

export interface ChipProps {
  label: string;
  icon?: string;
  active?: boolean;
  count?: number; // compteur de filtre (ex: « Actives (9) »)
  onPress?: () => void;
  tone?: 'primary' | 'success' | 'warning';
  style?: ViewStyle;
}

export function Chip({ label, icon, active = false, count, onPress, tone = 'primary', style }: ChipProps) {
  const activeBg =
    tone === 'success' ? palette.successContainer : tone === 'warning' ? palette.warning : palette.primaryContainer;
  const activeFg =
    tone === 'success' ? palette.onSuccessContainer : tone === 'warning' ? palette.onWarningDark : palette.onPrimaryContainer;
  const activeFont = type.labelLg;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.base,
        { minHeight: minTouch - 8, paddingHorizontal: 14 },
        active ? { backgroundColor: activeBg } : { backgroundColor: palette.surfaceContainerHighest },
        pressed && { opacity: 0.8 },
        style as object,
      ]}
    >
      {icon ? <Icon name={icon} size={14} color={active ? activeFg : palette.textTertiary} /> : null}
      <Text
        style={[active ? activeFont : type.labelMd, { color: active ? activeFg : palette.textTertiary }]}
        numberOfLines={1}
      >
        {label}
        {typeof count === 'number' ? ` (${count})` : ''}
      </Text>
    </Pressable>
  );
}

/** Rail horizontal scrollable de chips (overflow-x-auto des maquettes) */
export function ChipRail({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.railContent, style as object]}
      style={styles.rail}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 9999,
    justifyContent: 'center',
  },
  rail: { marginHorizontal: -16 },
  railContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
});
