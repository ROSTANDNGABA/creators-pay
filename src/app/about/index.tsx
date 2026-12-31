/**
 * about — À propos (statique, contenu VERBATIM de l'original /apropos).
 * Ajout léger cohérent : mention « Présentation académique — Institut Saint Jean ».
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthBrand } from '@/components/auth/AuthBrand';
import { AppHeader, Card, Icon, Screen } from '@/components/ui';
import { palette, type } from '@/theme';

export default function About() {
  const router = useRouter();

  return (
    <Screen scroll contentStyle={styles.content}>
      <AppHeader title="À propos" showBack onBack={() => router.back()} />

      <AuthBrand />

      <Card padding={16}>
        <View style={styles.cardCol}>
          <Text style={styles.cardTitle}>Créateurs Pay</Text>
          <Text style={styles.cardText}>
            CREATORS PAY est une plateforme qui permet aux créateurs de diffuser leurs contenus
            vidéo, de développer leur communauté et de percevoir leurs revenus via Mobile Money
            grâce aux abonnements.
          </Text>
        </View>
      </Card>

      <Card padding={16}>
        <View style={styles.cardCol}>
          <Text style={styles.cardTitle}>Version</Text>
          <View style={styles.versionRow}>
            <Icon name="info" size={16} color={palette.primary} />
            <Text style={styles.versionText}>Version 1.0.0</Text>
          </View>
        </View>
      </Card>

      <Card padding={16}>
        <View style={styles.cardCol}>
          <Text style={styles.cardTitle}>Projet</Text>
          <Text style={styles.cardText}>
            EC INP3286 — Conception d&apos;application Mobile (Expo · React Native · TypeScript ·
            Supabase)
          </Text>
        </View>
      </Card>

      <Card level="low" padding={12}>
        <View style={styles.footerCol}>
          <View style={styles.footerRow}>
            <Icon name="copyright" size={16} color={palette.textTertiary} />
            <Text style={styles.footerText}>© 2026 CREATORS PAY.</Text>
          </View>
          <Text style={styles.academicText}>Présentation académique — Institut Saint Jean</Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  cardCol: { gap: 6 },
  cardTitle: { ...type.labelLg, color: palette.textPrimary },
  cardText: { ...type.bodyMd, color: palette.textTertiary },
  versionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  versionText: { ...type.bodyMd, color: palette.textSecondary },
  footerCol: { alignItems: 'center', gap: 4 },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  footerText: { ...type.bodySm, color: palette.textTertiary },
  academicText: { ...type.bodySm, color: palette.textTertiary, textAlign: 'center' },
});
