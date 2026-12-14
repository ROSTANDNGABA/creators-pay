import { colors, fonts } from '@/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';

export function EmptyState({ title, message, actionLabel, onAction }: { title: string; message?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.wrap} accessibilityRole="summary">
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} variant="secondary" /> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 10,
    padding: 32,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.cardHigh,
    borderStyle: 'dashed',
  },
  title: {
    fontFamily: fonts.uiSemi,
    fontSize: 20,
    lineHeight: 28,
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontFamily: fonts.ui,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
