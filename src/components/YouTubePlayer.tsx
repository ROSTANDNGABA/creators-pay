import { palette, radius, type } from '@/theme';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type YouTubePlayerProps = {
  videoId: string;
  height?: number;
};

// Chargement dynamique pour garder le fallback web sans embarquer la WebView native.
let YoutubePlayerNative: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  YoutubePlayerNative = require('react-native-youtube-iframe').default;
} catch {
  // Le lecteur natif n'est pas disponible sur cette plateforme.
}

export function YouTubePlayer({ videoId, height = 220 }: YouTubePlayerProps) {
  const [playerError, setPlayerError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    setPlayerError(false);
    setAttempt((current) => current + 1);
  };

  if (!YoutubePlayerNative) {
    return (
      <View style={[styles.fallback, { height }]} accessibilityLabel="Vidéo YouTube">
        <Text style={styles.fallbackText}>Lecteur vidéo indisponible sur cet appareil.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.player, { height }]}>
      <YoutubePlayerNative
        key={`${videoId}-${attempt}`}
        height={height}
        videoId={videoId}
        useLocalHTML
        baseUrlOverride="https://lonelycpp.github.io/react-native-youtube-iframe/iframe.html"
        onReady={() => setPlayerError(false)}
        onError={() => setPlayerError(true)}
        webViewProps={{
          onError: () => setPlayerError(true),
        }}
      />
      {playerError ? (
        <View style={styles.errorOverlay} accessibilityLiveRegion="polite">
          <Text style={styles.fallbackText}>La lecture n’a pas pu démarrer.</Text>
          <Text style={styles.fallbackHint}>Vérifie ta connexion, puis réessaie.</Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={retry} style={styles.action}>
              <Text style={styles.actionText}>Réessayer</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  player: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: radius.card,
    backgroundColor: palette.lightBlack,
  },
  fallback: {
    backgroundColor: palette.surfaceContainerLow,
    borderRadius: radius.card,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 8,
    backgroundColor: palette.surfaceContainerLow,
  },
  fallbackText: {
    ...type.labelLg,
    color: palette.textPrimary,
    textAlign: 'center',
  },
  fallbackHint: {
    ...type.bodySm,
    color: palette.textTertiary,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 4,
  },
  action: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: palette.primary,
  },
  actionText: {
    ...type.labelMd,
    color: palette.onPrimaryContainer,
  },
});
