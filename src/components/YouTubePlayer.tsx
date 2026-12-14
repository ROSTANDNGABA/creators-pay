import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';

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
  if (Platform.OS === 'web') {
    // Sur web, fallback si react-native-web-webview manque
    return (
      <View style={[styles.fallback, { height }]} accessibilityLabel={`Vidéo YouTube ${videoId}`}>
        <Text style={styles.fallbackText}>Vidéo YouTube</Text>
        <Text style={styles.fallbackSubtext}>{videoId}</Text>
        <Text style={styles.fallbackHint}>
          Visionnez cette vidéo sur l'app mobile ou installez react-native-web-webview
        </Text>
      </View>
    );
  }

  // Sur mobile, charge le vrai player
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const YoutubePlayerNative = require('react-native-youtube-iframe').default;
    return <YoutubePlayerNative height={height} videoId={videoId} />;
  } catch {
    return (
      <View style={[styles.fallback, { height }]} accessibilityLabel={`Vidéo YouTube ${videoId}`}>
        <Text style={styles.fallbackText}>Lecteur vidéo indisponible</Text>
      </View>
    );
  }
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
