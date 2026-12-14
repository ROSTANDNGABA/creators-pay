import React from 'react';
import { Image, Text, View } from 'react-native';
import { Badge, Card } from '@/components/ui';
import { colors, typography } from '@/theme';
import type { Content } from '@/types/database';

export function ContentCard({ item, onPress }: { item: Content; onPress: () => void }) {
  return (
    <Card onPress={onPress} accessibilityLabel={item.title} style={{ padding: 0, overflow: 'hidden' }} testID="content-card">
      {item.thumbnail_url ? (
        <Image source={{ uri: item.thumbnail_url }} style={{ height: 160, backgroundColor: colors.well }} accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ height: 160, backgroundColor: colors.well }} />
      )}
      <View style={{ padding: 14, gap: 6 }}>
        <Text style={typography.h3} numberOfLines={2}>{item.title}</Text>
        <Text style={typography.muted}>@{item.creators?.username ?? 'créateur'}</Text>
        <Badge label={item.access_type === 'free' ? 'Gratuit' : 'Abonnement'} tone={item.access_type === 'free' ? 'success' : 'primary'} />
      </View>
    </Card>
  );
}
