import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, minTouch, radius, typography, withAlpha } from '@/theme';

type Props = TextInputProps & { label?: string; error?: string; multiline?: boolean };

export function Input({ label, error, multiline, style, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      {label ? <Text style={typography.label}>{label}</Text> : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textFaint}
        multiline={multiline}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline ? styles.multi : styles.single,
          focused && styles.focus,
          !!error && { borderColor: colors.failure },
          style,
        ]}
      />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  input: { backgroundColor: colors.well, borderColor: colors.border, borderWidth: 1, color: colors.text, fontFamily: fonts.ui, fontSize: 15, paddingHorizontal: 18 },
  single: { minHeight: minTouch + 4, borderRadius: radius.pill },
  multi: { borderRadius: radius.field, minHeight: 110, paddingVertical: 14, textAlignVertical: 'top' },
  focus: { borderColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.25, shadowRadius: 2, shadowOffset: { width: 0, height: 0 }, backgroundColor: withAlpha(colors.primary, 0.04) },
  error: { color: colors.failure, fontFamily: fonts.ui, fontSize: 12 },
});
