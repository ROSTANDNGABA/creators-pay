/**
 * Navigation basse claire avec cinq destinations stables.
 * revenue.tsx (cassé) est remplacé par studio.tsx — bouton « Publier » pointe
 * désormais vers une route réelle (/(creator)/new-content).
 */
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui';
import { palette, type } from '@/theme';

const TABS = [
  { name: 'index', label: 'Accueil', icon: 'home' },
  { name: 'search', label: 'Explorer', icon: 'explore' },
  { name: 'subscriptions', label: 'Abonnements', icon: 'subscriptions' },
  { name: 'studio', label: 'Studio', icon: 'video_library' },
  { name: 'profile', label: 'Vous', icon: 'person' },
];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.lightMuted,
        tabBarLabelStyle: { ...type.labelSm, fontSize: 10, letterSpacing: 0.15 },
        tabBarIconStyle: { marginBottom: 2, marginTop: 2 },
        tabBarStyle: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 68 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          borderRadius: 0,
          backgroundColor: palette.lightWhite,
          borderTopWidth: 1,
          borderTopColor: palette.lightBorder,
          marginHorizontal: 0,
          shadowColor: palette.lightBlack,
          shadowOpacity: 0.15,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: -4 },
          elevation: 12,
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ color }) => <Icon name={tab.icon} size={22} color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
