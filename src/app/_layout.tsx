import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { usePushRegistration } from '../hooks/usePushRegistration';
import { useSessionStore } from '../store/session';
import { colors, fonts } from '../theme';
import { resolveRedirect } from '../utils/guard';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const header = {
  headerShown: true,
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: fonts.title, color: colors.text },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
} as const;

function RootNavigator() {
  const { loading } = useAuth();
  const onboardingDone = useSessionStore((s) => s.onboardingDone);
  const suspended = useSessionStore((s) => s.suspended);
  const session = useSessionStore((s) => s.session);
  const segments = useSegments();
  usePushRegistration(session?.user.id);
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const target = resolveRedirect({ loggedIn: !!session, onboardingDone, suspended, segments: segments as string[] });
    if (target) router.replace(target as never);
  }, [loading, session, onboardingDone, suspended, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="onboarding/index" />
      <Stack.Screen name="suspended/index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(creator)" />
      <Stack.Screen name="creator/[id]" options={{ ...header, title: 'Créateur' }} />
      <Stack.Screen name="content/[id]" options={{ ...header, title: 'Contenu' }} />
      <Stack.Screen name="checkout/[offerId]" options={{ ...header, title: 'Paiement Mobile Money' }} />
      <Stack.Screen name="receipt/[paymentId]" options={{ ...header, title: 'Reçu' }} />
      <Stack.Screen name="history/index" options={{ ...header, title: 'Historique des paiements' }} />
      <Stack.Screen name="notifications/index" options={{ ...header, title: 'Notifications' }} />
      <Stack.Screen name="creator-request/index" options={{ ...header, title: 'Devenir créateur' }} />
      <Stack.Screen name="profil/index" options={{ ...header, title: 'Mon profil' }} />
      <Stack.Screen name="preferences/index" options={{ ...header, title: 'Préférences' }} />
      <Stack.Screen name="apropos/index" options={{ ...header, title: 'À propos' }} />
      <Stack.Screen name="design-demo/index" options={{ ...header, title: 'Composants' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);
  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <QueryClientProvider client={client}>
          <AuthProvider>
            <StatusBar style="light" />
            <RootNavigator />
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
