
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
import { palette } from '@/theme';

type IntendedRole = 'subscriber' | 'creator';


const ROLE_HINTS: Record<IntendedRole, string> = {
  subscriber: 'Passeport d’accès exclusif aux masterclasses et replays privés.',
  creator: 'Monétisez vos vidéos YouTube & recevez vos royalties instantanément.',
};

export default function Register() {
  const { signUp } = useAuth();
  const emailRef = useRef<TextInputInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmPasswordRef = useRef<TextInputInstance>(null);
  const [intendedRole, setIntendedRole] = useState<IntendedRole>('subscriber');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/' as never);
  }

  async function handleSubmit() {
    setError('');

    if (!displayName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Tous les champs sont obligatoires.');
      return;
    }
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    try {
      setSubmitting(true);

      await signUp(email, password, displayName, phone || undefined, intendedRole);
      setPassword('');
      setConfirmPassword('');
      router.push({
        pathname: '/(auth)/verify-otp',
        params: { email: email.trim(), mode: 'signup' },
      } as never);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur inconnue est survenue.');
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
              <Text style={styles.title}>Créez votre compte</Text>
              <Text style={styles.sub}>
                En 2 minutes, accédez aux masterclasses premium ou commencez à
                monétiser vos contenus.
              </Text>
            </View>

            {/* ── Formulaire ───────────────────────────────────────────── */}
            <View style={styles.form}>
              {/* Profil (système : intended_role, métadonnée sans effet métier) */}
              <View style={styles.roleWrap}>
                <View style={styles.roleRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Profil abonné"
                    onPress={() => setIntendedRole('subscriber')}
                    style={({ pressed }) => [
                      styles.roleCard,
                      intendedRole === 'subscriber' && styles.roleCardActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Icon
                      name="person"
                      size={19}
                      color={intendedRole === 'subscriber' ? palette.lightWhite : palette.lightMutedStrong}
                    />
                    <Text
                      style={[
                        styles.roleText,
                        intendedRole === 'subscriber' && styles.roleTextActive,
                      ]}
                    >
                      Abonné
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Profil créateur"
                    onPress={() => setIntendedRole('creator')}
                    style={({ pressed }) => [
                      styles.roleCard,
                      intendedRole === 'creator' && styles.roleCardActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Icon
                      name="video_camera_front"
                      size={19}
                      color={intendedRole === 'creator' ? palette.lightWhite : palette.lightMutedStrong}
                    />
                    <Text
                      style={[
                        styles.roleText,
                        intendedRole === 'creator' && styles.roleTextActive,
                      ]}
                    >
                      Créateur
                    </Text>
                  </Pressable>
                </View>
                <Text style={styles.roleHint}>{ROLE_HINTS[intendedRole]}</Text>
              </View>

              <AuthField
                label="Nom complet"
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Ton nom complet"
                icon="badge"
                autoCapitalize="words"
                autoComplete="name"
                autoCorrect
                returnKeyType="next"
                onSubmitEditing={() => TextInput.State.focusTextInput(emailRef.current ?? undefined)}
              />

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
                onSubmitEditing={() => TextInput.State.focusTextInput(phoneRef.current ?? undefined)}
                inputRef={emailRef}
              />

              <AuthField
                label="Numéro Mobile Money (facultatif)"
                value={phone}
                onChangeText={setPhone}
                placeholder="6 77 12 34 56"
                icon="phone_android"
                keyboardType="phone-pad"
                autoComplete="tel"
                returnKeyType="next"
                onSubmitEditing={() => TextInput.State.focusTextInput(passwordRef.current ?? undefined)}
                inputRef={phoneRef}
              />

              <AuthField
                label="Mot de passe"
                value={password}
                onChangeText={setPassword}
                placeholder="Au moins 8 caractères"
                icon="lock"
                secret
                autoCapitalize="none"
                autoComplete="new-password"
                returnKeyType="next"
                onSubmitEditing={() => TextInput.State.focusTextInput(confirmPasswordRef.current ?? undefined)}
                inputRef={passwordRef}
              />

              <AuthField
                label="Confirmer le mot de passe"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Répète ton mot de passe"
                icon="lock"
                secret
                autoCapitalize="none"
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                inputRef={confirmPasswordRef}
              />

              {error ? (
                <View style={styles.errorRow} accessibilityRole="alert">
                  <Icon name="warning" size={15} color={palette.lightDanger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* ── CTA pilule noire (écritures blanches) ───────────────── */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Créer mon compte"
                onPress={handleSubmit}
                disabled={submitting}
                style={({ pressed }) => [styles.cta, (pressed || submitting) && styles.ctaPressed]}
              >
                {submitting ? (
                  <ActivityIndicator color={palette.lightWhite} />
                ) : (
                  <Text style={styles.ctaText}>Créer mon compte</Text>
                )}
              </Pressable>
            </View>

            {/* ── Footer — bascule connexion ─────────────────────────── */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Déjà un compte ? </Text>
              <Link href="/(auth)/login" asChild>
                <Text style={styles.footerLink}>Se connecter</Text>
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
  pressed: { opacity: 0.85 },

  heroWrap: { gap: 8, marginBottom: 18 },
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

  form: { gap: 14 },

  // Sélecteur de profil — deux cartes, active = noire pleine
  roleWrap: { gap: 8 },
  roleRow: { flexDirection: 'row', gap: 12 },
  roleCard: {
    flex: 1,
    height: 58,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: palette.lightBorder,
    backgroundColor: palette.lightWhite,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  roleCardActive: { backgroundColor: palette.lightBlack, borderColor: palette.lightBlack },
  roleText: { fontFamily: 'Inter_600SemiBold', fontSize: 14.5, color: palette.lightTextSecondary },
  roleTextActive: { color: palette.lightWhite },
  roleHint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 17,
    color: palette.lightMuted,
    textAlign: 'center',
  },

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
