/**
 * suspended — compte suspendu (account_flags.suspended_at — via refreshProfile).
 * Texte et issue inchangés vs code original : aucune autre sortie possible,
 * la garde racine ramène ici tant que le flag est actif.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Icon, Screen } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { palette, type } from '@/theme';

export default function Suspended() {
  const { signOut } = useAuth();

  return (
    <Screen scroll={false} style={{ justifyContent: 'center' }}>
      <Card level="default" padding={20} glow="warning">
        <View style={styles.iconWrap}>
          <View style={styles.pill}>
            <Icon name="block" size={26} color={palette.warning} />
          </View>
        </View>
        <Text style={styles.title}>Compte suspendu</Text>
        <Text style={styles.message}>
          Votre compte est temporairement suspendu. Contactez le support Creators Pay si vous pensez
          qu&apos;il s&apos;agit d&apos;une erreur.
        </Text>
        <Button label="Se déconnecter" variant="secondary" icon="logout" full onPress={() => void signOut()} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: 'center', marginBottom: 12 },
  pill: {
    width: 64,
    height: 64,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,185,95,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...type.headlineSm, color: palette.textPrimary, textAlign: 'center', marginBottom: 8 },
  message: { ...type.bodyMd, color: palette.textTertiary, textAlign: 'center', marginBottom: 16 },
});
