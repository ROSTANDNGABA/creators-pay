/**
 * Card — panneaux blancs avec des surfaces légèrement nuancées et une ombre discrète.
 * Le halo vert reste réservé aux cartes principales (solde, onboarding).
 */
import React, { useState } from 'react';
import { Animated, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { alpha, palette, radius, shadow } from '../../theme';

export type CardLevel = 'lowest' | 'low' | 'default' | 'high';

const SURFACES: Record<CardLevel, string> = {
  lowest: palette.surfaceContainerLowest,
  low: palette.surfaceContainerLow,
  default: palette.surfaceContainer,
  high: palette.surfaceContainerHigh,
};

export interface CardProps {
  level?: CardLevel;
  padding?: number;
  radiusSize?: 'card' | 'cardLg';
  glow?: 'primary' | 'success' | 'warning' | 'none'; // blob ambiant en coin
  style?: ViewStyle;
  children?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export function Card({
  level = 'default',
  padding = 16,
  radiusSize = 'card',
  glow = 'none',
  style,
  children,
  onPress,
  accessibilityLabel,
}: CardProps) {
  if (onPress) {
    return (
      <CardPressable
        level={level}
        padding={padding}
        radiusSize={radiusSize}
        glow={glow}
        style={style}
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </CardPressable>
    );
  }
  const r = radiusSize === 'cardLg' ? radius.cardLg : radius.card;
  const glowColor =
    glow === 'primary'
      ? alpha.primary20
      : glow === 'success'
        ? alpha.success15
        : glow === 'warning'
          ? alpha.warning12
          : null;

  return (
    <View
      style={[
        styles.base,
        { backgroundColor: SURFACES[level], borderRadius: r, padding },
        shadow.card,
        style as object,
      ]}
    >
      {glowColor && <View style={[styles.glow, { backgroundColor: glowColor, borderRadius: r }]} />}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

/** Carte pressable (hover violet : glow + opacité) */
export interface CardPressableProps extends CardProps {
  onPress?: () => void;
}

export function CardPressable({ onPress, level = 'default', padding = 16, radiusSize = 'card', glow = 'none', style, children, accessibilityLabel }: CardPressableProps) {
  const [scale] = useState(() => new Animated.Value(1));
  const r = radiusSize === 'cardLg' ? radius.cardLg : radius.card;

  const handlePressIn = () =>
    Animated.spring(scale, { toValue: 0.98, useNativeDriver: true, speed: 40 }).start();
  const handlePressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40 }).start();

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style as object]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          styles.base,
          {
            backgroundColor: SURFACES[level],
            borderRadius: r,
            padding,
          },
          shadow.card,
          pressed && { shadowColor: palette.primaryContainer, shadowOpacity: 0.3, shadowRadius: 24, elevation: 10 },
        ]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

/** Liseré supérieur dégradé violet (cartes auth / reçus — maquettes connexion, reçu retrait) */
export function GradientRail() {
  // approximation RN du dégradé from-transparent via-primary to-transparent
  return <View style={styles.railTop} />;
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
  content: { zIndex: 1 },
  glow: {
    position: 'absolute',
    top: -48,
    right: -48,
    width: 140,
    height: 140,
    opacity: 0.5,
    zIndex: 0,
  },
  railTop: { position: 'absolute', top: 0, left: 40, right: 40, height: 2, backgroundColor: alpha.primary40, zIndex: 2 },
});
