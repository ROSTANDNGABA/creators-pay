import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '@/theme';
import { Button } from './Button';

export function EmptyState({ title, message, actionLabel, onAction }: { title: string; message?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.wrap} accessibilityRole="summary">
      <Text style={[typography.h3, { textAlign: 'center' }]}>{title}</Text>
      {message ? <Text style={[typography.muted, { textAlign: 'center' }]}>{message}</Text> : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} variant="secondary" /> : null}
    </View>
  );
}
const styles = StyleSheet.create({ wrap: { alignItems: 'center', gap: 10, padding: 32, borderRadius: 24, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' } });
