/**
 * Input — champ clair à icône leading, anneau de focus vert et placeholder contrasté.
 * Variante « metric » : chiffres tabulaires (montants).
 */
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { palette, radius, type, minTouch } from '../../theme';
import { Icon } from './Icon';

export interface InputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  icon?: string; // icône leading
  trailing?: React.ReactNode; // clear, œil, bouton inline…
  onTrailingPress?: () => void;
  secret?: boolean;
  keyboardType?: 'default' | 'numeric' | 'number-pad' | 'phone-pad' | 'email-address';
  multiline?: boolean;
  metric?: boolean; // tabular-nums, texte Inter 600
  disabled?: boolean;
  error?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
  style?: ViewStyle;
}

export function Input({
  value,
  onChangeText,
  placeholder,
  icon,
  trailing,
  onTrailingPress,
  secret = false,
  keyboardType = 'default',
  multiline = false,
  metric = false,
  disabled = false,
  error,
  autoCapitalize = 'sentences',
  autoFocus = false,
  onSubmitEditing,
  style,
}: InputProps) {
  const [focused, setFocused] = React.useState(false);
  const handleFocus = () => setFocused(true);
  const handleBlur = () => setFocused(false);

  const hasError = Boolean(error);

  return (
    <View style={[styles.wrap, style as object]}>
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          focused && styles.fieldFocused,
          hasError && styles.fieldError,
          disabled && { opacity: 0.5 },
        ]}
      >
        {icon ? <Icon name={icon} size={18} color={focused ? palette.primaryContainer : palette.textTertiary} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.textFaint}
          secureTextEntry={secret}
          keyboardType={keyboardType}
          multiline={multiline}
          editable={!disabled}
          autoCapitalize={autoCapitalize}
          autoFocus={autoFocus}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={onSubmitEditing}
          accessibilityLabel={placeholder}
          style={[
            metric ? type.metricSm : type.bodyLg,
            styles.text,
            { color: palette.textPrimary },
            multiline && { height: 104, textAlignVertical: 'top', paddingTop: 12 },
          ] as TextStyle[]}
        />
        {trailing ? (
          <Pressable onPress={onTrailingPress} hitSlop={8} disabled={!onTrailingPress}>
            {trailing}
          </Pressable>
        ) : null}
      </View>
      {hasError ? <Text style={[type.bodySm, { color: palette.danger }, styles.error]}>{error}</Text> : null}
    </View>
  );
}

/** Œil masquer/afficher (trailing des mots de passe) */
export function EyeToggle({ visible, onPress }: { visible: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel={visible ? 'Masquer' : 'Afficher'}>
      <Icon name={visible ? 'visibility_off' : 'visibility'} size={18} color={palette.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: minTouch + 8,
    paddingHorizontal: 16,
    borderRadius: 9999,
    backgroundColor: palette.surfaceContainerLowest,
  },
  fieldMultiline: {
    borderRadius: radius.field,
    alignItems: 'flex-start',
    paddingTop: 14,
  },
  fieldFocused: {
    shadowColor: palette.primaryContainer,
    shadowOpacity: 0.25,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  fieldError: {
    shadowColor: palette.dangerBright,
    shadowOpacity: 0.25,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 0 },
  },
  text: { flex: 1 },
  error: { marginTop: 6, paddingHorizontal: 4 },
});
