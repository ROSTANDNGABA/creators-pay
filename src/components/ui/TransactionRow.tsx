import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, figureStyle, fonts, radius, spacing, withAlpha, type StatusTone } from '@/theme';
import { Badge } from './Badge';

type Props = {
  title: string;
  subtitle: string;
  amountFormatted: string;
  positive?: boolean;
  statusLabel: string;
  tone: StatusTone;
};

export function TransactionRow({
  title,
  subtitle,
  amountFormatted,
  positive = true,
  statusLabel,
  tone,
}: Props) {
  const iconColor = positive ? colors.success : colors.primaryText;
  const iconBg = positive ? withAlpha(colors.success, 0.12) : withAlpha(colors.primary, 0.16);

  return (
    <View style={styles.row}>
      <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
        <Ionicons
          name={positive ? 'arrow-down-outline' : 'arrow-up-outline'}
          size={18}
          color={iconColor}
        />
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      <View style={styles.right}>
        <Text
          style={[
            styles.amount,
            { color: positive ? colors.success : colors.text },
          ]}
          numberOfLines={1}
        >
          {amountFormatted}
        </Text>
        <Badge label={statusLabel} tone={tone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.uiSemi, fontSize: 14, color: colors.text },
  subtitle: { fontFamily: fonts.ui, fontSize: 12, color: colors.textMuted },
  right: { alignItems: 'flex-end', gap: 4 },
  amount: { ...figureStyle, fontSize: 14 },
});
