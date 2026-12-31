/**
 * Screen — conteneur d'écran : safe-areas, fond clair, gutter 16,
 * scroll optionnel, halo vert optionnel (héros onboarding/paiement),
 * réserve bottom-nav si tab bar flottante.
 */
import React from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { alpha, palette, spacing } from '../../theme';

export interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean; // marge horizontale gutter
  bottomNav?: boolean; // réserve sous la bottom-nav flottante
  glow?: 'top' | 'none'; // faisceau violet ambiant en haut
  style?: ViewStyle;
  contentStyle?: ViewStyle;
}

export function Screen({
  children,
  scroll = true,
  padded = true,
  bottomNav = false,
  glow = 'none',
  style,
  contentStyle,
}: ScreenProps) {
  const inner = (
    <View style={[styles.inner, padded && styles.padded, contentStyle as object]}>{children}</View>
  );

  return (
    <SafeAreaView style={[styles.safe, style as object]} edges={['top']}>
      {glow === 'top' && <View style={styles.glowBlob} pointerEvents="none" />}
      {scroll ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, bottomNav && { paddingBottom: spacing.bottomNav }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.fill, bottomNav && styles.bottomNavPad]}>{inner}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.surface },
  fill: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  inner: { gap: 16 },
  padded: { paddingHorizontal: spacing.screenH, paddingTop: 8 },
  bottomNavPad: { paddingBottom: spacing.bottomNav },
  glowBlob: {
    position: 'absolute',
    top: -80,
    alignSelf: 'center',
    width: 300,
    height: 160,
    borderRadius: 160,
    backgroundColor: alpha.primary12,
    opacity: 0.8,
  },
});
