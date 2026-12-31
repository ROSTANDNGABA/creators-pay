/**
 * Root layout — CREATORS PAY · thème clair, surfaces blanches et vert de marque.
 * Providers : GestureHandlerRootView > SafeAreaProvider > QueryClient > AuthProvider > ToastProvider.
 * Garde de navigation : resolveRedirect (utils/guard) — logique identique au code original.
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useSessionStore } from '@/store/session';
import { usePushRegistration } from '@/hooks/usePushRegistration';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { ToastProvider } from '@/components/ui';
import { palette } from '@/theme';
import { resolveRedirect } from '@/utils/guard';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { loading } = useAuth();
  const session = useSessionStore((s) => s.session);
  const onboardingDone = useSessionStore((s) => s.onboardingDone);
  const suspended = useSessionStore((s) => s.suspended);
  const explicitLogout = useSessionStore((s) => s.explicitLogout);
  const creatorId = useSessionStore((s) => s.creator?.id);
  const segments = useSegments();
  usePushRegistration(session?.user.id);
  useRealtimeSync(session?.user.id, creatorId);

  useEffect(() => {
    if (loading) return;
    const target = resolveRedirect({
      loggedIn: !!session,
      onboardingDone,
      suspended,
      explicitLogout,
      segments: segments as string[],
    });
    if (target) router.replace(target as never);
  }, [loading, session, onboardingDone, suspended, explicitLogout, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface }}>
        <ActivityIndicator color={palette.primaryContainer} size="large" />
      </View>
    );
  }

  // Les écrans autonomes (creator/[id], content/[id], checkout, receipt, history,
  // notifications, preferences, about, become-creator…) rendent leur propre
  // AppHeader (kit) selon les maquettes : aucun header natif n'est nécessaire.
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.surface } }}>
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="suspended" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(creator)" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
      })
  );

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palette.surface }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ToastProvider>
              <StatusBar style="dark" />
              <RootNavigator />
            </ToastProvider>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
