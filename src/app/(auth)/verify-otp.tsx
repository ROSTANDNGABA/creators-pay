import { Link, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors, withAlpha } from '@/theme';

function formatOtpError(error: unknown): string {
  const raw = error instanceof Error ? error.message : 'Code invalide ou expiré.';
  const lower = raw.toLowerCase();
  if (lower.includes('expired') || lower.includes('invalid')) {
    return 'Code OTP invalide ou expiré. Vérifie le code reçu ou demande un nouveau code.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Trop de tentatives. Patiente quelques instants avant de réessayer.';
  }
  return raw;
}

export default function VerifyOtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    email?: string;
    mode?: 'signup' | 'recovery';
  }>();
  const { verifyEmailOtp, resendEmailOtp } = useAuth();

  const mode = params.mode === 'recovery' ? 'recovery' : 'signup';
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleVerify() {
    setMessage('');
    setHasError(false);

    if (!email.trim()) {
      setHasError(true);
      setMessage('Renseigne ton adresse e-mail.');
      return;
    }
    const cleanCode = code.replace(/\s+/g, '');
    if (cleanCode.length < 6) {
      setHasError(true);
      setMessage('Saisis le code à 6 chiffres reçu par e-mail.');
      return;
    }

    try {
      setLoading(true);
      await verifyEmailOtp(email, cleanCode, mode);

      if (mode === 'recovery') {
        router.replace('/(auth)/reset-password' as Href);
      } else {
        router.replace('/(tabs)' as Href);
      }
    } catch (error) {
      setHasError(true);
      setMessage(formatOtpError(error));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || !email.trim()) return;
    setMessage('');
    setHasError(false);

    try {
      setResending(true);
      await resendEmailOtp(email, mode);
      setCooldown(60);
      setMessage('Un nouveau code vient d’être envoyé à ton adresse e-mail.');
    } catch (error) {
      setHasError(true);
      setMessage(formatOtpError(error));
    } finally {
      setResending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Text style={styles.logo}>CREATORS PAY</Text>
        <Text style={styles.title}>
          {mode === 'recovery' ? 'Code de réinitialisation' : 'Vérifie ton e-mail'}
        </Text>
        <Text style={styles.subtitle}>
          Saisis le code à 6 chiffres envoyé par e-mail pour confirmer ton identité.
        </Text>

        <Text style={styles.label}>Adresse e-mail</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="exemple@email.com"
          placeholderTextColor={colors.textFaint}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={styles.label}>Code OTP reçu par e-mail</Text>
        <TextInput
          style={[styles.input, styles.codeInput]}
          value={code}
          onChangeText={setCode}
          placeholder="123456"
          placeholderTextColor={colors.textFaint}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          maxLength={8}
        />

        {message !== '' && (
          <View
            style={[
              styles.feedbackBox,
              hasError ? styles.feedbackError : styles.feedbackSuccess,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                hasError ? styles.feedbackErrorText : styles.feedbackSuccessText,
              ]}
            >
              {message}
            </Text>
          </View>
        )}

        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.buttonText}>Valider le code</Text>
          )}
        </Pressable>

        <Pressable
          style={[styles.resendBtn, (cooldown > 0 || resending) && styles.buttonDisabled]}
          onPress={handleResend}
          disabled={cooldown > 0 || resending}
        >
          <Text style={styles.resendText}>
            {resending
              ? 'Envoi en cours...'
              : cooldown > 0
              ? `Renvoyer un code (${cooldown}s)`
              : 'Renvoyer un nouveau code'}
          </Text>
        </Pressable>

        <Link href="/(auth)/login" style={styles.link}>
          Retour à la connexion
        </Link>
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
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 28,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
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
    marginBottom: 18,
  },
  codeInput: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
  },
  feedbackBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
  },
  feedbackError: {
    backgroundColor: withAlpha(colors.failure, 0.14),
    borderColor: withAlpha(colors.failure, 0.35),
  },
  feedbackSuccess: {
    backgroundColor: withAlpha(colors.success, 0.14),
    borderColor: withAlpha(colors.success, 0.35),
  },
  feedbackText: {
    fontSize: 14,
    lineHeight: 20,
  },
  feedbackErrorText: {
    color: colors.failure,
  },
  feedbackSuccessText: {
    color: colors.success,
  },
  button: {
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  resendBtn: {
    marginTop: 18,
    alignItems: 'center',
    paddingVertical: 8,
  },
  resendText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  link: {
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 18,
    fontWeight: '600',
  },
});
