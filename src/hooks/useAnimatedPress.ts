import { useSharedValue } from 'react-native-reanimated';
import { motion } from '@/theme';

/**
 * Hook pour gérer l'animation de pression (scale) avec Reanimated.
 * Utilisé par Button et Card.
 */
export function useAnimatedPress(pressScale: number = motion.pressScale) {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    'worklet';
    scale.value = pressScale;
  };

  const handlePressOut = () => {
    'worklet';
    scale.value = 1;
  };

  return { scale, handlePressIn, handlePressOut };
}
