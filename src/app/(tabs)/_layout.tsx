import { colors, fonts, radius } from '@/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
function icon(name: IconName) {
  const render = ({ color, size }: { color: unknown; size: number }) => (
    <MaterialCommunityIcons name={name} size={size} color={String(color)} />
  );
  render.displayName = `TabIcon(${name})`;
  return render;
}

/** 
 * Barre de navigation flottante Obsidian Kinetic :
 * - Rayon xl (48px), fond surface-container-lowest/90 + backdrop-blur
 * - Élévation 3, ombre vers le haut
 * - 5 onglets, icônes Material 22px
 */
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
        tabBarActiveTintColor: colors.primaryContainer,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.uiMedium, fontSize: 11, letterSpacing: 0.5 },
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: bottomOffset,
          height: 64,
          borderRadius: radius.xl, // 48px
          backgroundColor: `${colors.cardHighest}F0`, // #353534 + F0 (94% opacité)
          borderTopWidth: 0,
          borderWidth: 0,
          paddingBottom: 8,
          paddingTop: 6,
          elevation: 8,
          shadowColor: colors.bg, // #131313 (noir profond)
          shadowOpacity: 0.5,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -1 },
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil', headerTitle: 'CREATORS PAY', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="search" options={{ title: 'Explorer', headerTitle: 'Explorer', tabBarIcon: icon('compass') }} />
      <Tabs.Screen name="subscriptions" options={{ title: 'Abonnements', headerTitle: 'Mes abonnements', tabBarIcon: icon('star-circle') }} />
      <Tabs.Screen name="revenue" options={{ title: 'Studio', headerTitle: 'Revenus', tabBarIcon: icon('chart-line') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', headerTitle: 'Mon profil', tabBarIcon: icon('account-circle') }} />
    </Tabs>
  );
}
