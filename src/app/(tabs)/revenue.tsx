import { Button, Card, EmptyState, MetricCard, Screen } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { spacing, typography } from '@/theme';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

/**
 * Écran Studio/Revenus : stats créateurs, dashboard analytique.
 * Visible par tous, mais nécessite statut créateur pour afficher données.
 */
export default function RevenueScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const isCreator = session?.user.user_metadata?.role === 'creator';

  if (!isCreator) {
    return (
      <Screen>
        <View style={styles.empty}>
          <EmptyState
            title="Espace créateur"
            message="Devenez créateur pour publier du contenu et générer des revenus."
            actionLabel="Devenir créateur"
            onAction={() => router.push('/creator-request')}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={{ gap: 12 }}>
          <Text style={typography.h2}>Tableau de bord</Text>
          <Text style={typography.muted}>
            Vos revenus et statistiques seront bientôt disponibles ici.
          </Text>
        </Card>

        <View style={styles.metrics}>
          <MetricCard label="Revenus du mois" value="0 FCFA" size="lg" />
          <MetricCard label="Abonnés actifs" value="0" size="md" />
          <MetricCard label="Contenus publiés" value="0" size="md" />
        </View>

        <Button
          label="Publier du contenu"
          onPress={() => router.push('/(creator)/publish')}
          variant="primary"
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.gutter,
  },
  scroll: {
    padding: spacing.gutter,
    gap: spacing.lg,
    paddingBottom: 100, // espace pour la tab bar flottante
  },
  metrics: {
    gap: spacing.md,
  },
});
