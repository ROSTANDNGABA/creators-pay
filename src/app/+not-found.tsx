import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { EmptyState, Screen } from '@/components/ui';

export default function NotFound() {
  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <EmptyState
          icon="explore"
          title="Page introuvable"
          message="Cette page n'existe pas ou a été déplacée."
          action={{ label: "Retour à l'accueil", icon: 'home', onPress: () => router.replace('/(tabs)') }}
        />
      </View>
    </Screen>
  );
}
