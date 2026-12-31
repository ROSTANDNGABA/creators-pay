/**
 * Avatar — cercle avec ring violet 2px, badge verified incrusté en bas-droite,
 * dot de présence vert. Fallback : initiales sur surface high.
 */
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { palette, type } from '../../theme';
import { Icon } from './Icon';

export interface AvatarProps {
  uri?: string;
  initials?: string;
  size?: number; // 32 (header) → 80 (profil)
  verified?: boolean;
  presence?: boolean; // dot vert « En ligne »
  ringColor?: string;
}

export function Avatar({
  uri,
  initials,
  size = 44,
  verified = false,
  presence = false,
  ringColor = palette.primaryContainer,
}: AvatarProps) {
  const badge = Math.max(12, Math.round(size * 0.3));
  return (
    <View style={{ width: size, height: size }}>
      {uri ? <AvatarPhoto key={uri} uri={uri} size={size} ringColor={ringColor} initials={initials} /> : <AvatarFallback size={size} ringColor={ringColor} initials={initials} />}
      {verified ? (
        <View style={[styles.verified, { width: badge, height: badge, borderRadius: badge / 2 }]}>
          <Icon name="verified" size={badge - 4} color={palette.success} />
        </View>
      ) : null}
      {presence ? <View style={[styles.presence, { width: Math.max(10, size * 0.22) }]} /> : null}
    </View>
  );
}

function AvatarPhoto({ uri, size, ringColor, initials }: { uri: string; size: number; ringColor: string; initials?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <AvatarFallback size={size} ringColor={ringColor} initials={initials} /> : (
    <Image
      source={{ uri }}
      style={[styles.img, { width: size, height: size, borderColor: ringColor }]}
      accessibilityLabel="Avatar"
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
}

function AvatarFallback({ size, ringColor, initials }: { size: number; ringColor: string; initials?: string }) {
  return (
    <View style={[styles.fallback, { width: size, height: size, borderColor: ringColor }]} accessibilityLabel={initials ? `Avatar ${initials}` : 'Avatar'}>
      <Text style={[type.labelLg, { color: palette.textSecondary, fontSize: size * 0.34, lineHeight: size * 0.4 }]}>
        {(initials ?? 'CP').slice(0, 2).toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  img: { borderRadius: 9999, borderWidth: 2 },
  fallback: {
    borderRadius: 9999,
    borderWidth: 2,
    backgroundColor: palette.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verified: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    backgroundColor: palette.surfaceContainerLowest,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presence: {
    position: 'absolute',
    bottom: 1,
    right: -2,
    aspectRatio: 1,
    borderRadius: 9999,
    backgroundColor: palette.success,
    borderWidth: 2,
    borderColor: palette.surface,
  },
});
