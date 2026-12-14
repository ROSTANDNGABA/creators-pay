import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, figureStyle, fonts, radius, spacing, withAlpha, type StatusTone } from '@/theme';
import { Badge } from './Badge';
import { Card } from './Card';

type Props = {
  creatorName: string;
  offerName: string;
  priceFormatted: string;
  expiresLabel: string;
  statusLabel: string;
  tone: StatusTone;
  onPress?: () => void;
};

export function SubscriptionCard({
  creatorName,
  offerName,
  priceFormatted,
  expiresLabel,
  statusLabel,
  tone,
  onPress,
}: Props) {
  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {creatorName.replace('@', '').slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.meta}>
          <Text style={styles.offer} numberOfLines={1}>
            {offerName}
          </Text>
          <Text style={styles.creator} numberOfLines={1}>
            {creatorName}
          </Text>
        </View>
        <Badge label={statusLabel} tone={tone} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.price}>{priceFormatted}</Text>
        <Text style={styles.expires}>{expiresLabel}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: withAlpha(colors.primary, 0.16),
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.title, fontSize: 14, color: colors.primaryText },
  meta: { flex: 1, gap: 2 },
  offer: { fontFamily: fonts.title, fontSize: 16, color: colors.text },
  creator: { fontFamily: fonts.ui, fontSize: 13, color: colors.textMuted },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  price: { ...figureStyle, fontSize: 15, color: colors.primaryText },
  expires: { fontFamily: fonts.ui, fontSize: 12, color: colors.textMuted },
});
