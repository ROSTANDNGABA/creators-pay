/**
 * AuthBrand — bloc d'identité des écrans d'authentification (maquette bienvenue) :
 * monogramme 72px sur surface high + wordmark CREATORS PAY + tagline micro-label.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { palette, radius, type } from '@/theme';
import { BrandMark } from '@/components/ui/BrandMark';

export function AuthBrand({ tagline = 'Your Content • Your Value • Your Earnings' }: { tagline?: string }) {
  return (
    <View style={styles.wrap} accessibilityLabel="Creators Pay">
      <View style={styles.monogram}>
        <BrandMark size={72} />
      </View>
      <View style={styles.wordRow}>
        <Text style={[type.headlineSm, styles.word]}>CREATORS</Text>
        <Text style={[type.headlineSm, styles.wordPay]}>PAY</Text>
      </View>
      <Text style={styles.tagline}>{tagline}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10 },
  monogram: {
    width: 72,
    height: 72,
    borderRadius: radius.cardLg,
    backgroundColor: palette.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  wordRow: { flexDirection: 'row', gap: 6 },
  word: { color: palette.textPrimary, letterSpacing: 0.4 },
  wordPay: { color: palette.primary, letterSpacing: 0.4 },
  tagline: {
    ...type.labelSm,
    color: palette.textTertiary,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
});
