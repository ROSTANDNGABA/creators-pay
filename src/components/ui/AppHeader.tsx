/**
 * AppHeader — header mobile Stitch : fond surface translucide + shadow,
 * [retour 44] [logo + titre/sous-titre] | [cloche + dot] [avatar + présence].
 * Variantes : 'screen' (titre centré après retour), 'app' (logo + titre à gauche).
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { palette, type, minTouch, shadow } from '../../theme';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { BrandMark } from './BrandMark';
import { useAuth } from '@/context/AuthContext';
import { useMyProfile } from '@/features/useCreators';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  notificationCount?: number;
  avatarUri?: string | null;
  right?: React.ReactNode;
  style?: ViewStyle;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  notificationCount = 0,
  avatarUri,
  right,
  style,
}: AppHeaderProps) {
  const router = useRouter();
  const { user } = useAuth();
  const profile = useMyProfile(user?.id);
  const resolvedAvatar = avatarUri ?? profile.data?.profile?.avatar_url ?? user?.user_metadata?.avatar_url ?? undefined;

  return (
    <View style={[styles.wrap, shadow.header, style as object]}>
      {showBack ? (
        <Pressable
          onPress={onBack ?? (() => router.back())}
          accessibilityRole="button"
          accessibilityLabel="Retour"
          style={styles.backBtn}
        >
          <Icon name="arrow_back_ios_new" size={20} color={palette.textSecondary} />
        </Pressable>
      ) : null}

      <View style={styles.center}>
        <View style={styles.logoRow}>
          <BrandMark size={24} />
          <Text style={[type.labelSm, styles.brand]} numberOfLines={1}>
            CREATORS <Text style={{ color: palette.primary }}>PAY</Text>
          </Text>
        </View>
        <Text style={[type.headlineSm, styles.title]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[type.bodySm, styles.subtitle]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.right}>
        {right ?? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              onPress={() => router.push('/notifications' as never)}
              style={styles.iconBtn}
            >
              <Icon name="notifications" size={20} color={palette.textSecondary} />
              {notificationCount > 0 ? <View style={styles.dot} /> : null}
            </Pressable>
            <Pressable onPress={() => router.push('/(tabs)/profile' as never)} accessibilityRole="button" accessibilityLabel="Mon profil">
              <Avatar uri={resolvedAvatar} initials={profile.data?.profile?.display_name ?? user?.email?.slice(0, 2)} size={36} />
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: palette.surface,
    gap: 10,
  },
  backBtn: {
    width: minTouch,
    height: minTouch,
    borderRadius: 9999,
    backgroundColor: palette.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { flex: 1, alignItems: 'center', gap: 1 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brand: { color: palette.textSecondary, letterSpacing: 1.4 },
  title: { color: palette.textPrimary, textAlign: 'center' },
  subtitle: { color: palette.textTertiary, textAlign: 'center' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: minTouch - 8,
    height: minTouch - 8,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 8,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.success,
  },
});
