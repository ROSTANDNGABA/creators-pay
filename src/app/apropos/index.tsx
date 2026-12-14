import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, withAlpha } from '@/theme';

export default function AProposScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logo}>
        <Ionicons name="play-circle" size={48} color={colors.primary} />
      </View>

      <Text style={styles.appName}>CREATORS PAY</Text>
      <Text style={styles.version}>Version 1.0.0</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>À propos</Text>
        <Text style={styles.cardText}>
          CREATORS PAY est une plateforme qui permet aux créateurs de diffuser
          leurs contenus vidéo, de développer leur communauté et de percevoir
          leurs revenus via Mobile Money grâce aux abonnements.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Projet</Text>
        <Text style={styles.cardText}>
          EC INP3286 — Conception d’application Mobile (Expo · React Native ·
          TypeScript · Supabase)
        </Text>
      </View>

      <Text style={styles.copyright}>Copyright © 2026 CREATORS PAY.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: 20,
    alignItems: 'center',
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: withAlpha(colors.primary, 0.12),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  appName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1.5,
    marginTop: 14,
  },
  version: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 24,
    marginTop: 4,
  },
  card: {
    width: '100%',
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  cardText: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 21,
  },
  copyright: {
    marginTop: 'auto',
    fontSize: 12,
    color: colors.textFaint,
    marginBottom: 12,
  },
});
