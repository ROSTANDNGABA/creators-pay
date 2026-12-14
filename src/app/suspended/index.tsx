import React from 'react';
import { Text } from 'react-native';
import { Button, Card, Screen } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { typography } from '@/theme';

export default function SuspendedScreen() {
  const { signOut } = useAuth();
  return (
    <Screen scroll={false} style={{ justifyContent: 'center' }}>
      <Card style={{ gap: 12 }}>
        <Text accessibilityRole="header" style={typography.h2}>Compte suspendu</Text>
        <Text style={typography.muted}>
          Votre compte est temporairement suspendu. Contactez le support Creators Pay si vous pensez qu’il s’agit d’une erreur.
        </Text>
      </Card>
      <Button label="Se déconnecter" variant="secondary" onPress={() => void signOut()} />
    </Screen>
  );
}
