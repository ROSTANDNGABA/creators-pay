import { colors, fonts, radius, spacing } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  unreadCount?: number;
  initials?: string;
  onBellPress?: () => void;
  onAvatarPress?: () => void;
};

export function AppHeader({
  unreadCount = 0,
  initials = 'CP',
  onBellPress,
  onAvatarPress,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.logoMark}>
          <Ionicons name="play" size={16} color={colors.onPrimaryContainer} />
        </View>
        <Text style={styles.brandText}>CREATORS PAY</Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          onPress={onBellPress}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="notifications-outline" size={22} color={colors.textMuted} />
          {unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mon profil"
          onPress={onAvatarPress}
          style={({ pressed }) => [pressed && { opacity: 0.8 }]}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials.slice(0, 2).toUpperCase()}</Text>
          </View>
          <View style={styles.presenceDot} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64, // h-16 (64px fixe comme dans la maquette)
    paddingHorizontal: spacing.gutterMobile,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: radius.DEFAULT, // rounded-xl (1rem)
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: fonts.title,
    fontSize: 18, // headline-sm
    lineHeight: 24,
    letterSpacing: -0.5,
    color: colors.text,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8, // w-2 h-2
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.bg,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.uiSemi,
    fontSize: 12,
    color: colors.textMuted,
  },
  presenceDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10, // w-2.5 h-2.5
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.bg,
  },
});
