
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Link, useRouter, type Href } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { colors, withAlpha } from '@/theme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  async function handleReset() {
    setMessage('');
    setHasError(false);

    if (!email.trim()) {
      setHasError(true);
      setMessage('Saisis ton adresse e-mail.');
      return;
    }

    try {
      setLoading(true);
      await resetPassword(email);
      router.push({
        pathname: '/(auth)/verify-otp',
        params: { email: email.trim(), mode: 'recovery' },
      } as Href);
    } catch (error: unknown) {
      setHasError(true);
      setMessage(
        error instanceof Error ? error.message : "Impossible d'envoyer la demande."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.logo}>CREATORS PAY</Text>
        <Text style={styles.title}>Mot de passe oublié ?</Text>
        <Text style={styles.subtitle}>
          Saisis ton adresse e-mail pour recevoir les instructions de réinitialisation.
        </Text>

        <Text style={styles.label}>Adresse e-mail</Text>
        <TextInput
          style={styles.input}
          placeholder="exemple@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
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
          style={styles.button}
          onPress={handleReset}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.buttonText}>Envoyer les instructions</Text>
          )}
        </Pressable>

        <Link href="/(auth)/login" style={styles.link}>
          Retour à la connexion
        </Link>
      </View>
    </View>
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
    marginBottom: 35,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 10,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 30,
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
    marginBottom: 22,
    color: colors.text,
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
    fontSize: 15,
    fontWeight: '700',
  },
  link: {
    color: colors.primary,
    textAlign: 'center',
    marginTop: 25,
    fontWeight: '700',
  },
  feedbackBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
  },
  feedbackError: {
    backgroundColor: withAlpha(colors.failure, 0.12),
    borderColor: withAlpha(colors.failure, 0.3),
  },
  feedbackSuccess: {
    backgroundColor: withAlpha(colors.success, 0.12),
    borderColor: withAlpha(colors.success, 0.3),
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
});
