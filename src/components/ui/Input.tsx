import { colors, fonts, minTouch, radius, typography } from '@/theme';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

type Props = TextInputProps & { label?: string; error?: string; multiline?: boolean };

export function Input({ label, error, multiline, style, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      {label ? <Text style={typography.labelMd}>{label}</Text> : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.outline} // outline (#938ea1) au lieu de textFaint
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
          !!error && { borderColor: colors.failure, borderWidth: 1 },
          style,
        ]}
      />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  input: {
    backgroundColor: colors.well, // surface-container-low
    borderColor: colors.border, // outline-variant
    borderWidth: 1,
    color: colors.text, // on-surface
    fontFamily: fonts.ui,
    fontSize: 15,
    paddingHorizontal: 18,
  },
  single: { minHeight: minTouch + 4, borderRadius: radius.pill },
  multi: { borderRadius: radius.DEFAULT, minHeight: 110, paddingVertical: 14, textAlignVertical: 'top' }, // DEFAULT = 1rem
  focus: {
    borderColor: colors.primaryContainer,
    borderWidth: 2,
    shadowColor: colors.primaryContainer,
    shadowOpacity: 0.25,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 0 },
  },
  error: { color: colors.failure, fontFamily: fonts.ui, fontSize: 12, lineHeight: 16 }, // body-sm
});
