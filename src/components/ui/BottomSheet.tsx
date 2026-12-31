/**
 * BottomSheet — drawer de filtres (maquette explorer : top radius 28, fond surface,
 * poignée, titre + boutons Réinitialiser / Appliquer en bas).
 */
import React from 'react';
import { Modal as RNModal, Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { palette, radius, type } from '../../theme';
import { Icon } from './Icon';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  style?: ViewStyle;
}

export function BottomSheet({ visible, onClose, title, children, actions, style }: BottomSheetProps) {
  return (
    <RNModal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Fermer le panneau" />
        <View style={[styles.sheet, style as object]}>
          <View style={styles.handle} />
          {title ? (
            <View style={styles.titleRow}>
              <Text style={[type.headlineSm, { color: palette.textPrimary, flex: 1 }]}>{title}</Text>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Fermer">
                <Icon name="close" size={18} color={palette.textTertiary} />
              </Pressable>
            </View>
          ) : null}
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
          {actions ? <View style={styles.actions}>{actions}</View> : null}
        </View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: palette.scrim },
  sheet: {
    backgroundColor: palette.surfaceContainer,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    maxHeight: '75%',
    paddingBottom: 24,
  },
  handle: {
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.surfaceContainerHighest,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  content: { paddingHorizontal: 20, gap: 16, paddingTop: 8 },
  actions: { paddingHorizontal: 20, paddingTop: 12, flexDirection: 'row', gap: 10 },
});
