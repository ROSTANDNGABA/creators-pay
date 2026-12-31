/**
 * Button — pill Obsidian Kinetic.
 * Maquettes : primary = violet plein + glow ; secondary = surface high ;
 * destructive = tint crimson ; ghost = texte seul. Icône optionnelle, état loading.
 */
import React, { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { alpha, minTouch, motion, palette, radius, shadow, type } from '../../theme';
import { Icon } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';
export type ButtonSize = 'md' | 'lg' | 'sm';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: string; // nom Stitch (Icon)
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  full?: boolean;
  style?: ViewStyle;
}

const VARIANTS: Record<ButtonVariant, { bg: string; fg: string; sh: ViewStyle; border?: string }> = {
  primary: { bg: palette.primaryContainer, fg: palette.onPrimaryContainer, sh: shadow.cta },
  secondary: { bg: palette.surfaceContainerHigh, fg: palette.textPrimary, sh: shadow.card },
  destructive: { bg: alpha.danger12, fg: palette.danger, sh: shadow.none },
  ghost: { bg: 'transparent', fg: palette.primary, sh: shadow.none },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  iconPosition = 'right',
  loading = false,
  disabled = false,
  full = false,
  style,
}: ButtonProps) {
  const [scale] = useState(() => new Animated.Value(1));
  const v = VARIANTS[variant];
  const busy = loading || disabled;

  const height = size === 'lg' ? 56 : size === 'md' ? 48 : 40;
  const fontPreset = size === 'sm' ? type.labelMd : type.labelLg;
  const iconSize = size === 'sm' ? 16 : 18;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: motion.pressScale, useNativeDriver: true, speed: 40 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40 }).start();
  };

  return (
    <Animated.View
      style={[
        { transform: [{ scale }] },
        full ? styles.fullWrap : styles.wrap,
        style as object,
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, busy: loading }}
        style={({ pressed }) => [
          styles.base,
          { minHeight: Math.max(height, minTouch) },
          { backgroundColor: v.bg, borderRadius: radius.pill },
          v.sh,
          pressed && variant === 'primary' && { shadowOpacity: 0.22 },
          busy && { opacity: disabled ? 0.45 : 1 },
        ]}
      >
        {loading ? (
          <Icon name="progress_activity" size={iconSize + 2} color={v.fg} />
        ) : (
          <View style={styles.row}>
            {icon && iconPosition === 'left' && (
              <Icon name={icon} size={iconSize} color={v.fg} />
            )}
            <Text
              style={[fontPreset, { color: v.fg }]}
              numberOfLines={1}
            >
              {label}
            </Text>
            {icon && iconPosition === 'right' && (
              <Icon name={icon} size={iconSize} color={v.fg} />
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start' },
  fullWrap: { alignSelf: 'stretch' },
  base: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
