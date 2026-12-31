/**
 * EmptyState — icône en cercle, titre, sous-titre, bouton action.
 */
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { alpha, palette, type } from '../../theme';
import { Icon } from './Icon';
import { Button, ButtonProps } from './Button';

export interface EmptyStateProps {
  icon: string;
  title: string;
  message?: string;
  action?: Omit<ButtonProps, 'style'>;
  style?: ViewStyle;
}

export function EmptyState({ icon, title, message, action, style }: EmptyStateProps) {
  return (
    <View style={[styles.wrap, style as object]} accessibilityLabel={`${title}${message ? `, ${message}` : ''}`}>
      <View style={styles.circle}>
        <Icon name={icon} size={26} color={palette.primary} />
      </View>
      <Text style={[type.headlineSm, { color: palette.textPrimary, textAlign: 'center' }]}>{title}</Text>
      {message ? (
        <Text style={[type.bodyMd, { color: palette.textTertiary, textAlign: 'center' }]}>{message}</Text>
      ) : null}
      {action ? <Button {...action} full /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 12, paddingVertical: 32, paddingHorizontal: 24 },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 9999,
    backgroundColor: alpha.primary12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});
