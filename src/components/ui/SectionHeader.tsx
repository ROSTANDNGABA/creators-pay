/**
 * SectionHeader — titre de section avec barre latérale colorée (w 6 × h 16 pill)
 * + action « Voir tout » à droite. Pattern récurrent accueil / explorer / profil.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { palette, type } from '../../theme';
import { Icon } from './Icon';

export interface SectionHeaderProps {
  title: string;
  accent?: string; // couleur de la barre : violet par défaut, vert pour revenus
  actionLabel?: string;
  onAction?: () => void;
  trailing?: React.ReactNode; // ex: « 12 nouvelles » badge
  style?: ViewStyle;
}

export function SectionHeader({
  title,
  accent = palette.primaryContainer,
  actionLabel,
  onAction,
  trailing,
  style,
}: SectionHeaderProps) {
  return (
    <View style={[styles.row, style as object]}>
      <View style={[styles.bar, { backgroundColor: accent }]} />
      <Text style={[type.headlineSm, styles.title]} numberOfLines={1}>
        {title}
      </Text>
      {trailing ?? null}
      <View style={{ flex: 1 }} />
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button" accessibilityLabel={actionLabel}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Text style={[type.labelMd, { color: palette.primary }]}>{actionLabel}</Text>
            <Icon name="chevron_right" size={14} color={palette.primary} />
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { width: 6, height: 16, borderRadius: 9999 },
  title: { color: palette.textPrimary, flexShrink: 1 },
});
