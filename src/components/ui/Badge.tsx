import { fonts, radius, toneColors, type StatusTone } from '@/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: StatusTone }) {
  const c = toneColors(tone);
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]} accessibilityLabel={label}>
      <Text style={[styles.text, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 12, // spacing légèrement augmenté
    paddingVertical: 4,
  },
  text: {
    fontFamily: fonts.uiSemi,
    fontSize: 10, // label-sm
    lineHeight: 14,
    letterSpacing: 0.4,
  },
});
