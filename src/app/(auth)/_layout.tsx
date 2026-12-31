import { Stack } from 'expo-router';

/** Groupe auth — headers masqués (chaque écran rend son propre en-tête kit). */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />;
}
