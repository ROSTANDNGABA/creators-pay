import { palette, radius, type } from '@/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type YouTubePlayerProps = {
  videoId: string;
  height?: number;
};

/** 
 * Wrapper YouTube pour web - fallback uniquement.
 * Le vrai player n'est disponible que sur mobile.
 */
export function YouTubePlayer({ videoId, height = 220 }: YouTubePlayerProps) {
  return (
    <View style={[styles.fallback, { height }]} accessibilityLabel={`Vidéo YouTube ${videoId}`}>
      <Text style={styles.fallbackText}>Vidéo YouTube</Text>
      <Text style={styles.fallbackSubtext}>{videoId}</Text>
      <Text style={styles.fallbackHint}>
        Visionnez cette vidéo sur l&apos;app mobile
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: palette.surfaceContainerLow,
    borderRadius: radius.card,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 8,
  },
  fallbackText: {
    ...type.labelLg,
    color: palette.textPrimary,
  },
  fallbackSubtext: {
    ...type.bodyMd,
    color: palette.textTertiary,
  },
  fallbackHint: {
    ...type.bodySm,
    color: palette.textFaint,
    textAlign: 'center',
    marginTop: 8,
  },
});
