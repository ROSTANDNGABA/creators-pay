/**
 * SegmentedTabs — rail pill (fond surface-container-lowest, segment actif violet plein).
 * Usages maquettes : auth (Mobile Money/Email), tabs lecteur (Description/Ressources/Commentaires),
 * périodes (7J/30J/6M/1A), tabs profil créateur (Offres/Vidéos/Exclusifs/À propos).
 */
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { palette, type, minTouch } from '../../theme';
import { Icon } from './Icon';

export interface TabItem {
  label: string;
  icon?: string;
  count?: number;
}

export interface SegmentedTabsProps {
  items: TabItem[];
  activeIndex: number;
  onChange: (index: number) => void;
  scrollable?: boolean; // tabs profil (scroll horizontal)
  style?: ViewStyle;
}

export function SegmentedTabs({ items, activeIndex, onChange, scrollable = false, style }: SegmentedTabsProps) {
  const tabs = items.map((item, i) => {
    const active = i === activeIndex;
    return (
      <Pressable
        key={item.label}
        onPress={() => onChange(i)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        style={({ pressed }) => [
          styles.tab,
          { minHeight: minTouch - 12 },
          active ? styles.tabActive : styles.tabInactive,
          pressed && { opacity: 0.85 },
        ]}
      >
        {item.icon ? (
          <Icon name={item.icon} size={14} color={active ? palette.onPrimaryContainer : palette.textTertiary} />
        ) : null}
        <Text
          style={[active ? type.labelLg : type.labelMd, { color: active ? palette.onPrimaryContainer : palette.textTertiary }]}
          numberOfLines={1}
        >
          {item.label}
          {typeof item.count === 'number' ? ` (${item.count})` : ''}
        </Text>
      </Pressable>
    );
  });

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.railScroll, style as object]}
        contentContainerStyle={styles.railScrollContent}
      >
        {tabs}
      </ScrollView>
    );
  }
  return (
    <View style={[styles.rail, style as object]}>{tabs}</View>
  );
}

const styles = StyleSheet.create({
  rail: {
    flexDirection: 'row',
    backgroundColor: palette.surfaceContainerLowest,
    borderRadius: 9999,
    padding: 4,
    gap: 4,
    alignSelf: 'stretch',
  },
  railScroll: { marginHorizontal: -16 },
  railScrollContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    paddingHorizontal: 14,
    flexGrow: 1,
  },
  tabActive: { backgroundColor: palette.primaryContainer },
  tabInactive: { backgroundColor: 'transparent' },
});
