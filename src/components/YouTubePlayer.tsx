import { colors, fonts, radius } from '@/theme';
import React, { useMemo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

type YouTubePlayerProps = {
  videoId: string;
  height?: number;
};

/** 
 * Wrapper YouTube avec fallback gracieux si react-native-web-webview manque.
 * Sur mobile, utilise react-native-youtube-iframe.
 * Sur web, affiche un fallback si la dépendance web manque.
 */
export function YouTubePlayer({ videoId, height = 220 }: YouTubePlayerProps) {
  // Charge le module natif une seule fois au montage
  const YoutubePlayerNative = useMemo(() => {
    if (Platform.OS === 'web') return null;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('react-native-youtube-iframe').default;
    } catch {
      return null;
    }
  }, []);

  if (Platform.OS === 'web' || !YoutubePlayerNative) {
    // Fallback si dépendance web manque ou erreur de chargement
    return (
      <View style={[styles.fallback, { height }]} accessibilityLabel={`Vidéo YouTube ${videoId}`}>
        <Text style={styles.fallbackText}>Vidéo YouTube</Text>
        <Text style={styles.fallbackSubtext}>{videoId}</Text>
        <Text style={styles.fallbackHint}>
          Visionnez cette vidéo sur l&apos;app mobile ou installez react-native-web-webview
        </Text>
      </View>
    );
  }

  // Sur mobile, charge le vrai player
  return <YoutubePlayerNative height={height} videoId={videoId} />;
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 8,
  },
  fallbackText: {
    fontFamily: fonts.uiSemi,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
  fallbackSubtext: {
    fontFamily: fonts.uiMedium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  fallbackHint: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: 8,
  },
});
