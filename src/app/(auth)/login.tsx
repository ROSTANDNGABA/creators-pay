
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Link, useRouter, type Href } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { colors, withAlpha } from '@/theme';

function formatAuthError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : fallback;
  const lower = raw.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Adresse e-mail ou mot de passe incorrect.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Ton adresse e-mail n’est pas encore confirmée. Vérifie ta boîte de réception.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Erreur réseau. Vérifie ta connexion internet et réessaie.';
  }
  return raw || fallback;
}

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);

  async function handleLogin() {
    setErrorMessage('');
    setNeedsVerification(false);
    if (!email.trim() || !password) {
      setErrorMessage('Renseigne ton adresse e-mail et ton mot de passe.');
      return;
    }

    try {
      setLoading(true);
      await signIn(email, password);
    } catch (error: unknown) {
      const raw = error instanceof Error ? error.message.toLowerCase() : '';
      if (raw.includes('email not confirmed')) {
        setNeedsVerification(true);
      }
      setErrorMessage(formatAuthError(error, 'Connexion impossible.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Text style={styles.logo}>CREATORS PAY</Text>
        <Text style={styles.title}>Bon retour !</Text>
        <Text style={styles.subtitle}>
          Connecte-toi pour retrouver tes créateurs préférés.
        </Text>

        <Text style={styles.label}>Adresse e-mail</Text>
        <TextInput
          style={styles.input}
          placeholder="exemple@email.com"
          placeholderTextColor={colors.textFaint}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Mot de passe</Text>
        <TextInput
          style={styles.input}
          placeholder="Ton mot de passe"
          placeholderTextColor={colors.textFaint}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Link href="/(auth)/forgot-password" style={styles.forgot}>
          Mot de passe oublié ?
        </Link>

        {errorMessage !== '' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
            {needsVerification && (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/(auth)/verify-otp',
                    params: { email: email.trim(), mode: 'signup' },
                  } as Href)
                }
              >
                <Text style={styles.verifyOtpLink}>
                  Saisir mon code OTP de confirmation
                </Text>
              </Pressable>
            )}
          </View>
        )}

        <Pressable
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.buttonText}>Se connecter</Text>
          )}
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Pas encore de compte ? </Text>
          <Link href="/(auth)/register" style={styles.link}>
            S’inscrire
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  logo: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 38,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 32,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    height: 54,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 15,
    color: colors.text,
    marginBottom: 20,
  },
  forgot: {
    color: colors.primary,
    textAlign: 'right',
    marginTop: -7,
    marginBottom: 24,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: withAlpha(colors.failure, 0.12),
    borderWidth: 1,
    borderColor: withAlpha(colors.failure, 0.3),
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: colors.failure,
    fontSize: 14,
    lineHeight: 20,
  },
  verifyOtpLink: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
  },
  button: {
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
  },
  footerText: {
    color: colors.textMuted,
  },
  link: {
    color: colors.primary,
    fontWeight: '700',
  },
});
