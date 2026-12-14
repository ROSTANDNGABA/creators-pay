import { colors, fonts, minTouch, motion, radius, shadows, withAlpha } from '@/theme';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    Easing,
    Pressable,
    StyleSheet,
    Text,
    View,
    type ViewStyle,
} from 'react-native';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
};

const easeOut = Easing.bezier(...motion.easingOut);

export function Button({ label, onPress, variant = 'primary', loading, disabled, icon, style, testID }: Props) {
  const inactive = disabled || loading;
  const v = variants[variant];
  const [scale] = useState(() => new Animated.Value(1));

  function animateTo(toValue: number) {
    Animated.timing(scale, {
      toValue,
      duration: motion.pressDuration,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!inactive, busy: !!loading }}
        disabled={!!inactive}
        onPress={onPress}
        onPressIn={() => !inactive && animateTo(motion.pressScale)}
        onPressOut={() => animateTo(1)}
        style={({ pressed, focused, hovered }: { pressed: boolean; focused?: boolean; hovered?: boolean }) => [
          styles.base,
          v.container,
          hovered && !inactive && variant === 'primary' && shadows.violetHalo,
          pressed && { opacity: 0.92 },
          focused && styles.focus,
          inactive && { opacity: 0.5 },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={v.text.color} />
        ) : (
          <View style={styles.row}>
            {icon}
            <Text style={[styles.label, v.text]}>{label}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTouch + 4,
    borderRadius: radius.pill,
    paddingHorizontal: 24,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: fonts.uiSemi, fontSize: 14, lineHeight: 20 }, // label-lg
  focus: {
    borderWidth: 2,
    borderColor: colors.primaryContainer,
    shadowColor: colors.primaryContainer,
    shadowOpacity: 0.25,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 0 },
  },
});

const variants = {
  primary: {
    container: { backgroundColor: colors.primaryContainer, borderColor: colors.primaryContainer },
    text: { color: colors.onPrimaryContainer },
  },
  secondary: {
    container: { backgroundColor: colors.card, borderColor: colors.border },
    text: { color: colors.text },
  },
  destructive: {
    container: { backgroundColor: withAlpha(colors.failureContainer, 0.12), borderColor: withAlpha(colors.failure, 0.25) },
    text: { color: colors.failure },
  },
} as const;
