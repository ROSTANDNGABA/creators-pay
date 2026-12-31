/**
 * MenuRow — ligne de réglages (profil paramètres) : icône en pastille,
 * titre + sous-titre, trailing custom (chevron / switch / badge), séparateur hairline.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { alpha, minTouch, palette, type } from '../../theme';
import { Icon } from './Icon';

export interface MenuRowProps {
  icon: string;
  label: string;
  sub?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  trailing?: React.ReactNode; // Switch, chevron, badge…
  onPress?: () => void;
  danger?: boolean;
  style?: ViewStyle;
}

export function MenuRow({
  icon,
  label,
  sub,
  tone = 'neutral',
  trailing,
  onPress,
  danger = false,
  style,
}: MenuRowProps) {
  const tint =
    tone === 'success' ? alpha.success15
    : tone === 'warning' ? alpha.warning12
    : tone === 'danger' ? alpha.danger12
    : tone === 'primary' ? alpha.primary12
    : palette.surfaceContainerHigh;
  const fg =
    tone === 'success' ? palette.success
    : tone === 'warning' ? palette.warning
    : tone === 'danger' ? palette.danger
    : tone === 'primary' ? palette.primary
    : palette.textTertiary;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }, style as object]}
    >
      <View style={[styles.pill, { backgroundColor: tint }]}>
        <Icon name={icon} size={18} color={danger ? palette.danger : fg} />
      </View>
      <View style={styles.texts}>
        <Text style={[type.labelLg, { color: danger ? palette.danger : palette.textPrimary }]} numberOfLines={1}>
          {label}
        </Text>
        {sub ? (
          <Text style={[type.bodySm, { color: palette.textTertiary }]} numberOfLines={2}>
            {sub}
          </Text>
        ) : null}
      </View>
      {trailing ?? (
        <Icon name="chevron_right" size={16} color={palette.textTertiary} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: minTouch,
    paddingVertical: 10,
  },
  pill: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
});
