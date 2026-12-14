import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts, radius, toneColors, type StatusTone } from '@/theme';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: StatusTone }) {
  const c = toneColors(tone);
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]} accessibilityLabel={label}>
      <Text style={[styles.text, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  text: { fontFamily: fonts.uiSemi, fontSize: 12 },
});
