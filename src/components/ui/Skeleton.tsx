/**
 * Skeleton — placeholder pulse (chargement cartes / listes).
 */
import React, { useEffect, useState } from 'react';
import { Animated, ViewStyle } from 'react-native';
import { palette, radius } from '../../theme';

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  rounded?: 'pill' | 'card' | 'small';
  style?: ViewStyle;
}

export function Skeleton({ width = '100%', height = 16, rounded = 'card', style }: SkeletonProps) {
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.9, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const r = rounded === 'pill' ? radius.pill : rounded === 'small' ? radius.small : radius.card;

  return (
    <Animated.View
      style={[
        {
          width: width as never,
          height,
          borderRadius: typeof r === 'number' ? r : 8,
          backgroundColor: palette.surfaceContainerHighest,
          opacity: pulse,
        },
        style as object,
      ]}
    />
  );
}
