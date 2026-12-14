import { Badge, Card } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Content } from '@/types/database';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

/**
 * Carte de contenu Obsidian Kinetic :
 * - Layout horizontal : thumbnail 112×80 + métadonnées
 * - Badge Gratuit/Abonnement
 * - Thumbnail avec overlay sombre
 */
export function ContentCard({ item, onPress }: { item: Content; onPress: () => void }) {
  const isFree = item.access_type === 'free';
  
  return (
    <Card 
      onPress={onPress} 
      accessibilityLabel={item.title} 
      style={styles.card} 
      testID="content-card"
    >
      {/* Thumbnail */}
      <View style={styles.thumbnailContainer}>
        {item.thumbnail_url ? (
          <Image 
            source={{ uri: item.thumbnail_url }} 
            style={styles.thumbnail} 
            accessibilityIgnoresInvertColors 
          />
        ) : (
          <View style={[styles.thumbnail, { backgroundColor: colors.well }]} />
        )}
        <View style={styles.thumbnailOverlay} />
      </View>

      {/* Métadonnées */}
      <View style={styles.meta}>
        <View style={styles.metaTop}>
          {/* Badge accès */}
          <Badge 
            label={isFree ? 'Gratuit' : 'Abonnement requis'} 
            tone={isFree ? 'success' : 'primary'}
          />
        </View>

        {/* Titre */}
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>

        {/* Créateur */}
        <Text style={styles.creator} numberOfLines={1}>
          {item.creators?.username ?? 'créateur'} • {item.categories?.name ?? 'Contenu'}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { 
    flexDirection: 'row', 
    gap: spacing.sm, 
    padding: spacing.sm,
  },
  thumbnailContainer: {
    position: 'relative',
    width: 112,
    height: 80,
    borderRadius: radius.DEFAULT,
    overflow: 'hidden',
    flexShrink: 0,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  meta: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
    minWidth: 0,
  },
  metaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  title: {
    fontFamily: fonts.uiSemi,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  creator: {
    fontFamily: fonts.ui,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textMuted,
  },
});
