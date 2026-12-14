import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { fonts, motion, radius, toneColors, type StatusTone } from '@/theme';

const easeOut = Easing.bezier(...motion.easingOut);

export function Toast({ message, tone = 'neutral' }: { message: string; tone?: StatusTone }) {
  const c = toneColors(tone);
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.95));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: motion.enterDuration,
        easing: easeOut,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: motion.enterDuration,
        easing: easeOut,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale]);

  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        { backgroundColor: c.bg, borderColor: c.border, opacity, transform: [{ scale }] },
      ]}
    >
      <Text style={[styles.text, { color: c.fg }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10 },
  text: { fontFamily: fonts.uiMedium, fontSize: 14, textAlign: 'center' },
});
