import { Stack } from 'expo-router';
import { colors, fonts } from '@/theme';

export default function CreatorLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTintColor: colors.text,
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { fontFamily: fonts.title, color: colors.text },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="dashboard" options={{ title: 'Espace Créateur' }} />
      <Stack.Screen name="contents" options={{ title: 'Mes contenus' }} />
      <Stack.Screen name="new-content" options={{ title: 'Nouveau contenu' }} />
      <Stack.Screen name="offers" options={{ title: 'Mes offres' }} />
      <Stack.Screen name="wallet" options={{ title: 'Revenus & Retraits' }} />
    </Stack>
  );
}
