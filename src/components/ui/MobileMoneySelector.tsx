import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { brand, colors, fonts, minTouch, radius, withAlpha } from '@/theme';

export type Operator = 'mtn_momo' | 'orange_money';
const OPERATORS: { id: Operator; label: string; accent: string }[] = [
  { id: 'mtn_momo', label: 'MTN MoMo', accent: brand.mtn },
  { id: 'orange_money', label: 'Orange Money', accent: brand.orange },
];

export function MobileMoneySelector({ value, onChange }: { value: Operator | null; onChange: (o: Operator) => void }) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {OPERATORS.map((o) => {
        const selected = value === o.id;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.id)}
            style={[styles.option, selected && { borderColor: colors.primary, backgroundColor: withAlpha(colors.primary, 0.12) }]}
          >
            <View style={[styles.dot, { backgroundColor: o.accent }]} />
            <Text style={styles.label}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  option: { flex: 1, minHeight: minTouch + 20, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  label: { color: colors.text, fontFamily: fonts.uiSemi, fontSize: 14 },
});
