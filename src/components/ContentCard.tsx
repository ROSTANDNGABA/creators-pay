import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { TabAvatar, TabBadge } from '@/components/ui/LightUI';
import { BrandMark } from '@/components/ui/BrandMark';
import { palette, type } from '@/theme';
import { getYouTubeThumbnailUrl } from '@/utils/youtube';
import type { Content } from '@/types/database';

export interface ContentCardProps {
  item: Content;
  onPress: () => void;
  featured?: boolean;
}

function candidatesFor(item: Content) {
  const videoId = item.youtube_video_id;
  return [...new Set([
    item.thumbnail_url,
    videoId ? getYouTubeThumbnailUrl(videoId) : null,
    videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : null,
  ].filter((uri): uri is string => Boolean(uri)))];
}

export function VideoThumbnail({ item, featured = false }: { item: Content; featured?: boolean }) {
  const candidates = candidatesFor(item);
  const [sourceIndex, setSourceIndex] = useState(0);
  const source = candidates[sourceIndex];
  const thumbStyle = [styles.thumbnail, featured && styles.featuredThumbnail];

  return (
    <View style={thumbStyle}>
      {source ? (
        <Image
          key={source}
          source={{ uri: source }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          accessibilityLabel={`Miniature de ${item.title}`}
          onError={() => setSourceIndex((index) => Math.min(index + 1, candidates.length))}
        />
      ) : (
        <View style={styles.thumbnailFallback}>
          <BrandMark size={featured ? 58 : 42} />
          <Icon name="play_arrow" size={22} color={palette.textSecondary} />
        </View>
      )}
      <View style={[styles.playButton, featured && styles.featuredPlayButton]}>
        <Icon name="play_arrow" size={featured ? 26 : 21} color={palette.textPrimary} />
      </View>
      <View style={styles.accessBadge}>
        <TabBadge label={item.access_type === 'free' ? 'Gratuit' : 'Abonnés'} tone={item.access_type === 'free' ? 'success' : 'neutral'} />
      </View>
    </View>
  );
}

export function ContentCard({ item, onPress, featured = false }: ContentCardProps) {
  const creator = item.creators;
  const creatorName = creator?.profiles?.display_name ?? creator?.username ?? 'Créateur';
  const initials = creatorName.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Voir ${item.title}`}
      style={({ pressed }) => [styles.card, featured && styles.featuredCard, pressed && styles.pressed]}
    >
      <VideoThumbnail item={item} featured={featured} />
      {featured ? (
        <View style={styles.featuredCopy}>
          <Text style={styles.featuredTitle} numberOfLines={2}>{item.title}</Text>
          <View style={styles.creatorLine}>
            <TabAvatar uri={creator?.profiles?.avatar_url} initials={initials} size={30} />
            <Text style={styles.creatorName} numberOfLines={1}>{creatorName}</Text>
            {creator?.username ? <Text style={styles.creatorHandle} numberOfLines={1}>@{creator.username}</Text> : null}
          </View>
        </View>
      ) : (
        <View style={styles.copy}>
          <TabAvatar uri={creator?.profiles?.avatar_url} initials={initials} size={42} />
          <View style={styles.texts}>
            <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
            <Text style={styles.meta} numberOfLines={1}>
              {creator?.username ? `@${creator.username}` : creatorName}
              {item.categories?.name ? `  ·  ${item.categories.name}` : ''}
            </Text>
          </View>
          <Icon name="more_vert" size={20} color={palette.textTertiary} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, width: '100%' },
  featuredCard: { gap: 0, overflow: 'hidden', borderRadius: 24, backgroundColor: palette.surfaceContainerLow },
  pressed: { opacity: 0.84 },
  thumbnail: { width: '100%', aspectRatio: 16 / 9, borderRadius: 18, overflow: 'hidden', backgroundColor: palette.surfaceContainerHigh },
  featuredThumbnail: { borderRadius: 0, aspectRatio: 1.56 },
  thumbnailFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: palette.surfaceContainerHigh },
  playButton: { position: 'absolute', alignSelf: 'center', top: '50%', marginTop: -19, width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(5, 12, 16, 0.78)', alignItems: 'center', justifyContent: 'center' },
  featuredPlayButton: { width: 48, height: 48, borderRadius: 24, marginTop: -24 },
  accessBadge: { position: 'absolute', bottom: 10, left: 10 },
  copy: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 2 },
  texts: { flex: 1, minWidth: 0, gap: 4 },
  title: { ...type.labelLg, color: palette.textPrimary, lineHeight: 21 },
  meta: { ...type.bodySm, color: palette.textTertiary },
  featuredCopy: { padding: 16, gap: 12 },
  featuredTitle: { ...type.headlineSm, color: palette.textPrimary, fontSize: 19, lineHeight: 25 },
  creatorLine: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  creatorName: { ...type.labelMd, color: palette.textSecondary, flexShrink: 0 },
  creatorHandle: { ...type.bodySm, color: palette.textTertiary, flex: 1, minWidth: 0 },
});
