/**
 * Badge — pill de statut (dots + teintes 12% + bordure 30%).
 * Maquettes : Confirmé/Actif = vert ; En attente/Escrow = ambre ; Échéance/Rejet = rouge ;
 * PRO/VIP = violet plein ; neutre = surface highest.
 */
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { alpha, palette, type } from '../../theme';
import { Icon } from './Icon';

export type BadgeTone =
  | 'neutral'
  | 'primary' // violet clair (texte)
  | 'primarySolid' // violet plein (PRO, LE PLUS POPULAIRE)
  | 'success'
  | 'successSolid'
  | 'warning'
  | 'warningSolid'
  | 'danger'
  | 'violetLight'; // texte violet clair sans fond

const TONES: Record<BadgeTone, { bg: string | null; fg: string; border?: string | null }> = {
  neutral: { bg: palette.surfaceContainerHighest, fg: palette.textTertiary, border: null },
  primary: { bg: alpha.primary12, fg: palette.primary, border: alpha.primary40 },
  primarySolid: { bg: palette.primaryContainer, fg: palette.onPrimaryContainer, border: null },
  success: { bg: alpha.success10, fg: palette.success, border: alpha.success30 },
  successSolid: { bg: palette.successContainer, fg: palette.onSuccessContainer, border: null },
  warning: { bg: alpha.warning12, fg: palette.warning, border: alpha.warning30 },
  warningSolid: { bg: palette.warning, fg: palette.onWarningDark, border: null },
  danger: { bg: alpha.danger12, fg: palette.danger, border: alpha.danger25 },
  violetLight: { bg: null, fg: palette.primary, border: null },
};

export interface BadgeProps {
  label?: string;
  tone?: BadgeTone;
  icon?: string;
  dot?: boolean; // pastille 6px devant
  uppercase?: boolean; // micro-labels (labelSm)
  solid?: boolean;
  style?: ViewStyle;
}

export function Badge({
  label,
  tone = 'neutral',
  icon,
  dot = false,
  uppercase = true,
  style,
}: BadgeProps) {
  const t = TONES[tone];
  const fg = t.fg;
  return (
    <View
      style={[
        styles.base,
        t.bg ? { backgroundColor: t.bg } : null,
        t.border ? { borderWidth: 1, borderColor: t.border } : null,
        style as object,
      ]}
      accessibilityRole="text"
      accessibilityLabel={label}
    >
      {dot && <View style={[styles.dot, { backgroundColor: fg }]} />}
      {icon && !dot && <Icon name={icon} size={11} color={fg} />}
      {label ? (
        <Text style={[type.labelSm, { color: fg }]} numberOfLines={1}>
          {uppercase ? label.toUpperCase() : label}
        </Text>
      ) : null}
    </View>
  );
}

/** Badge de durée (coin des thumbnails — schedule) */
export function DurationBadge({ label }: { label: string }) {
  return (
    <View style={styles.duration}>
      <Text style={[type.labelSm, { color: palette.textPrimary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 9999,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  duration: {
    backgroundColor: 'rgba(14, 14, 14, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
});
