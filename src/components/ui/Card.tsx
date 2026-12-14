import { colors, elevation, motion, radius, withAlpha } from '@/theme';
import React, { useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

type Props = {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  level?: 0 | 1 | 2 | 3;
  testID?: string;
  accessibilityLabel?: string;
};

const easeOut = Easing.bezier(...motion.easingOut);

export function Card({ children, onPress, style, level = 1, testID, accessibilityLabel }: Props) {
  const bg =
    level === 0
      ? elevation.level1
      : level === 2 || level === 3
        ? elevation.level3
        : elevation.level2;

  const [scale] = useState(() => new Animated.Value(1));

  function animateTo(toValue: number) {
    Animated.timing(scale, {
      toValue,
      duration: motion.pressDuration,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
  }

  if (!onPress) {
    return (
      <View testID={testID} style={[styles.card, { backgroundColor: bg }, style]}>
        {children}
      </View>
    );
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={() => animateTo(motion.cardPressScale)}
        onPressOut={() => animateTo(1)}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.card,
          { backgroundColor: bg },
          (pressed || hovered) && styles.hover,
          style,
        ]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg, // 2rem (32px), conforme DESIGN.md
    borderWidth: 1,
    borderColor: colors.border, // outline-variant
    padding: 16,
  },
  hover: {
    backgroundColor: colors.cardHigh, // surface-container-high au hover
    borderColor: withAlpha(colors.primaryContainer, 0.4),
    shadowColor: colors.primaryContainer,
    shadowOpacity: 0.12,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 12 },
  },
});
