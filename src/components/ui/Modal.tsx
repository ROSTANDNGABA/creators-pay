/** Modale claire, scrim assombri et actions accessibles au clavier. */
import React from 'react';
import { Modal as RNModal, Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { palette, radius, shadow, type } from '../../theme';
import { Icon } from './Icon';

export interface ModalProps {
  visible: boolean;
  onClose?: () => void;
  title?: string;
  icon?: string;
  dismissable?: boolean;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  style?: ViewStyle;
}

export function Modal({ visible, onClose, title, icon, dismissable = true, children, actions, style }: ModalProps) {
  return (
    <RNModal transparent visible={visible} animationType="fade" onRequestClose={onClose} accessibilityViewIsModal>
      <Pressable style={styles.scrim} onPress={dismissable ? onClose : undefined} accessibilityLabel="Fermer">
        <Pressable style={[styles.sheet, style as object]} onPress={() => undefined}>
          <View style={styles.handle} />
          {title ? (
            <View style={styles.titleRow}>
              {icon ? <Icon name={icon} size={18} color={palette.primary} /> : null}
              <Text style={[type.headlineSm, { color: palette.textPrimary, flex: 1 }]}>{title}</Text>
              {onClose && dismissable ? (
                <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Fermer">
                  <Icon name="close" size={18} color={palette.textTertiary} />
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
            {children}
          </ScrollView>
          {actions ? <View style={styles.actions}>{actions}</View> : null}
        </Pressable>
      </Pressable>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: palette.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    alignSelf: 'stretch',
    backgroundColor: palette.modalSurface,
    borderRadius: radius.cardLg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 20,
    gap: 16,
    ...shadow.overlay,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.surfaceContainerHighest,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  actions: { flexDirection: 'row', gap: 10 },
});
