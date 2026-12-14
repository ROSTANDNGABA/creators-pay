import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, shadows } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
function icon(name: IconName) {
  const render = ({ color, size }: { color: unknown; size: number }) => (
    <Ionicons name={name} size={size} color={String(color)} />
  );
  render.displayName = `TabIcon(${name})`;
  return render;
}

// Barre de navigation flottante (mobile) : pilule détachée du bord, fond « well », bordure 1 px + safe area.
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12);

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.title, color: colors.text },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.uiMedium, fontSize: 11 },
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: bottomOffset,
          height: 64,
          borderRadius: radius.pill,
          backgroundColor: colors.well,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: colors.border,
          paddingBottom: 8,
          paddingTop: 6,
          ...shadows.violetHalo,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil', headerTitle: 'CREATORS PAY', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="search" options={{ title: 'Explorer', headerTitle: 'Explorer', tabBarIcon: icon('search-outline') }} />
      <Tabs.Screen name="subscriptions" options={{ title: 'Abonnements', headerTitle: 'Mes abonnements', tabBarIcon: icon('card-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', headerTitle: 'Mon profil', tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
