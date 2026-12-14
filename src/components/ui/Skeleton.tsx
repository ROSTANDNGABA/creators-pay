import React, { useEffect, useState } from 'react';
import { Animated, type DimensionValue } from 'react-native';
import { colors } from '@/theme';

export function Skeleton({ height = 16, width = '100%', radius = 12 }: { height?: number; width?: DimensionValue; radius?: number }) {
  const [o] = useState(() => new Animated.Value(0.4));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 0.9, duration: 700, useNativeDriver: true }),
      Animated.timing(o, { toValue: 0.4, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View accessibilityLabel="Chargement" style={{ height, width, borderRadius: radius, backgroundColor: colors.card, opacity: o }} />;
}
