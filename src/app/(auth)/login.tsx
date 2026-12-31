
import { Link, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthField } from '@/components/auth/AuthKit';
import { Icon } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { formatAuthError } from '@/lib/auth-errors';
import { useSessionStore } from '@/store/session';
import { palette } from '@/theme';

export default function Login() {
  const { signIn, refreshProfile } = useAuth();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/' as never);
  }

  async function handleSubmit() {
    setError('');
    if (!email.trim() || !password) {
      setError('Renseigne ton adresse e-mail et ton mot de passe.');
      return;
    }
    try {
      setSubmitting(true);
      await signIn(email.trim(), password);
      // Une approbation peut avoir eu lieu pendant que la session était fermée.
      // Charger le statut frais avant de choisir l’écran d’arrivée.
      await refreshProfile();
      const creator = useSessionStore.getState().creator;
      router.replace((creator?.status === 'approved' ? '/(tabs)/studio' : '/') as never);
    } catch (err) {
      const formatted = formatAuthError(err);
      setError(formatted.message);
      if (formatted.needsVerification) {
        router.push({
          pathname: '/(auth)/verify-otp',
          params: { email: email.trim(), mode: 'signup' },
        } as never);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retour"
              onPress={handleBack}
              style={styles.backButton}
            >
              <Icon name="arrow_back_ios_new" size={17} color={palette.lightBlack} />
            </Pressable>
          </View>

          <View style={styles.body}>
            {/* ── Titre ────────────────────────────────────────────────── */}
            <View style={styles.heroWrap}>
              <Text style={styles.title}>Bon retour !</Text>
              <Text style={styles.sub}>
                Connectez-vous pour retrouver vos abonnements et masterclasses.
              </Text>
            </View>

            {/* ── Formulaire ───────────────────────────────────────────── */}
            <View style={styles.form}>
              <AuthField
                label="Adresse e-mail"
                value={email}
                onChangeText={setEmail}
                placeholder="nom@gmail.com"
                icon="alternate_email"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
                onSubmitEditing={() => TextInput.State.focusTextInput(passwordRef.current ?? undefined)}
              />

              <AuthField
                label="Mot de passe"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••••••"
                icon="lock"
                secret
                autoCapitalize="none"
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                inputRef={passwordRef}
              />

              {/* Session conservée · mot de passe oublié (même ligne) */}
              <View style={styles.optionsRow}>
                <View style={styles.rememberRow}>
                  <Icon name="check_circle" size={14} color={palette.lightSuccess} />
                  <Text style={styles.rememberText}>Session conservée</Text>
                </View>
                <Link href="/(auth)/forgot-password" asChild>
                  <Text style={styles.forgotLink}>Mot de passe oublié ?</Text>
                </Link>
              </View>

              {error ? (
                <View style={styles.errorRow} accessibilityRole="alert">
                  <Icon name="warning" size={15} color={palette.lightDanger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* ── CTA pilule noire (écritures blanches) ───────────────── */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Se connecter"
                onPress={handleSubmit}
                disabled={submitting}
                style={({ pressed }) => [styles.cta, (pressed || submitting) && styles.ctaPressed]}
              >
                {submitting ? (
                  <ActivityIndicator color={palette.lightWhite} />
                ) : (
                  <Text style={styles.ctaText}>Se connecter</Text>
                )}
              </Pressable>

              {/* Mobile Money : annonce honnête, aucun faux parcours */}
              <View style={styles.mmChip}>
                <Icon name="phone_android" size={13} color={palette.lightMuted} />
                <Text style={styles.mmText}>Connexion Mobile Money · bientôt</Text>
              </View>
            </View>

            {/* ── Footer — bascule inscription ─────────────────────────── */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Pas encore de compte ? </Text>
              <Link href="/(auth)/register" asChild>
                <Text style={styles.footerLink}>Créer un compte</Text>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.lightWhite },
  flex: { flex: 1, backgroundColor: palette.lightWhite },
  content: { flexGrow: 1, paddingBottom: 28 },
  header: { minHeight: 56, justifyContent: 'center', paddingHorizontal: 20 },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.lightField,
  },
  body: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 20 },

  heroWrap: { gap: 8, marginBottom: 26 },
  title: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.6,
    color: palette.lightBlack,
  },
  sub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: palette.lightMuted,
    maxWidth: 330,
  },

  form: { gap: 16 },

  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -2,
  },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rememberText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: palette.lightMutedSubtle },
  forgotLink: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 18, color: palette.lightBlack },

  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errorText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    color: palette.lightDanger,
  },

  cta: {
    height: 56,
    borderRadius: 999,
    backgroundColor: palette.lightBlack,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    // ombre douce : détache le CTA de la page blanche
    shadowColor: palette.lightAction,
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  ctaPressed: { opacity: 0.9 },
  ctaText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    letterSpacing: 0.2,
    color: palette.lightWhite,
  },

  mmChip: {
    alignSelf: 'center',
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.lightField,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  mmText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: palette.lightMuted },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    paddingTop: 26,
  },
  footerText: { fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 20, color: palette.lightMuted },
  footerLink: { fontFamily: 'Inter_600SemiBold', fontSize: 13.5, lineHeight: 20, color: palette.lightBlack },
});
