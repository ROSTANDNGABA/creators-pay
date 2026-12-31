/**
 * Toast — système global (provider dans _layout racine) : pill flottante
 * au-dessus de la bottom-nav, icône + message, auto-dismiss.
 * Maquettes : « Demande de retrait initialisée » (check vert, bg surface highest, shadow xl).
 */
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { palette, radius, shadow, spacing, type } from '../../theme';
import { Icon } from './Icon';

export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

interface ToastMsg {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastApi {
  show: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastApi>({ show: () => undefined });

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

const TONES: Record<ToastTone, { color: string; icon: string }> = {
  success: { color: palette.success, icon: 'check_circle' },
  info: { color: palette.primary, icon: 'info' },
  warning: { color: palette.warning, icon: 'warning' },
  danger: { color: palette.danger, icon: 'warning' },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const idRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      if (timer.current) clearTimeout(timer.current);
      const id = ++idRef.current;
      setToast({ id, message, tone });
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 240, useNativeDriver: true }).start(() =>
          setToast(null),
        );
      }, 2600);
    },
    [opacity],
  );

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast ? (
        <Animated.View
          key={toast.id}
          pointerEvents="none"
          style={[styles.wrap, { opacity }]}
        >
          <View style={styles.toast}>
            <Icon name={TONES[toast.tone].icon} size={18} color={TONES[toast.tone].color} />
            <Text style={[type.labelLg, { color: palette.textPrimary }]} numberOfLines={2}>
              {toast.message}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    bottom: spacing.bottomNav + 8,
    left: spacing.screenH,
    right: spacing.screenH,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.pill,
    backgroundColor: palette.surfaceContainerHighest,
    ...shadow.card,
  },
});
