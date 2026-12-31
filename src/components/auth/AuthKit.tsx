/**
 * AuthKit — briques partagées des écrans auth v1.0.5 « Welcome Light ».
 *
 *  - AuthCollageHeader : bandeau mosaïque inclinée (mêmes tuiles que le
 *    welcome, angle -16°), rogné par les bords avec fondu blanc en bas +
 *    bouton retour flottant. L'identité visuelle du welcome est ainsi
 *    poursuivie sur login/register.
 *  - AuthField : champ contrôlé simple, sans changement de layout au focus,
 *    avec réglages clavier, navigation au champ suivant et œil de révélation.
 *
 * Aucune logique métier ici : présentation pure (les écrans gardent leurs
 * handlers et la navigation réelle). Aucune nouvelle dépendance :
 * react-native-svg est déjà utilisé par le welcome et BarChart.
 */
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Icon } from '@/components/ui';
import { palette } from '@/theme';

// ─── Bandeau collage + retour ────────────────────────────────────────────────

export function AuthCollageHeader({
  tiles,
  onBack,
  height = 170,
}: {
  tiles: number[]; // require() Metro → nombres
  onBack: () => void;
  height?: number;
}) {
  return (
    <View style={[styles.zone, { height }]}>
      <View style={styles.grid}>
        {tiles.map((t, i) => (
          <Image key={i} source={t} style={styles.tile} />
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retour"
        onPress={onBack}
        style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
      >
        <Icon name="arrow_back_ios_new" size={17} color={palette.lightBlack} />
      </Pressable>

      {/* Fondu vers le blanc — même signature que le welcome */}
      <Svg style={styles.fade} pointerEvents="none">
        <Defs>
          <LinearGradient id="authFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.lightWhite} stopOpacity="0" />
            <Stop offset="1" stopColor={palette.lightWhite} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#authFade)" />
      </Svg>
    </View>
  );
}

// ─── Champ de formulaire ────────────────────────────────────────────────────

export interface AuthFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  icon: string;
  secret?: boolean;
  keyboardType?: 'default' | 'numeric' | 'number-pad' | 'phone-pad' | 'email-address';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoComplete?: 'name' | 'email' | 'tel' | 'password' | 'new-password' | 'off';
  autoCorrect?: boolean;
  returnKeyType?: 'done' | 'next' | 'go';
  onSubmitEditing?: () => void;
  inputRef?: React.RefObject<TextInputInstance | null>;
}

export function AuthField({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  secret = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoComplete = 'off',
  autoCorrect = false,
  returnKeyType = 'next',
  onSubmitEditing,
  inputRef,
}: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.field}>
        <Icon name={icon} size={18} color={palette.lightIcon} />
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.lightPlaceholder}
          secureTextEntry={secret ? !revealed : false}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={autoCorrect}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          selectionColor={palette.lightBlack}
          underlineColorAndroid="transparent"
          disableFullscreenUI
        />
        {secret ? (
          <Pressable
            onPress={() => setRevealed((v) => !v)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          >
            <Icon name={revealed ? 'visibility_off' : 'visibility'} size={18} color={palette.lightMutedStrong} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Collage
  zone: {
    height: 170,
    overflow: 'hidden',
    backgroundColor: palette.lightWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
    transform: [{ rotate: '-16deg' }],
  },
  tile: {
    width: 118,
    height: 118,
    borderRadius: 14,
    backgroundColor: palette.lightTile,
  },
  back: {
    position: 'absolute',
    top: 12,
    left: 16,
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: palette.lightWhite,
    borderWidth: 1,
    borderColor: 'rgba(17,17,17,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    // ombre douce : détache le bouton des tuiles
    shadowColor: palette.lightAction,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  backPressed: { opacity: 0.7 },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 56,
  },

  // Champ
  wrap: { gap: 8 },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.2,
    color: palette.lightTextSecondary,
    paddingLeft: 4,
  },
  field: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: palette.lightBorder,
    backgroundColor: palette.lightWhite,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    color: palette.lightBlack,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
