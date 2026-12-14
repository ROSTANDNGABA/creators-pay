
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../services/supabase';
import { colors } from '@/theme';

export default function ResetPasswordScreen() {
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  async function handleUpdatePassword() {
    setMessage('');
    setHasError(false);

    if (password.length < 8) {
      setHasError(true);
      setMessage('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (password !== confirmPassword) {
      setHasError(true);
      setMessage('Les deux mots de passe ne correspondent pas.');
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      setMessage('Mot de passe modifié avec succès.');

      router.replace('/(tabs)');
    } catch (error) {
      setHasError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : 'Impossible de modifier le mot de passe.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.logo}>CREATORS PAY</Text>

        <Text style={styles.title}>Nouveau mot de passe</Text>

        <Text style={styles.subtitle}>
          Choisis un nouveau mot de passe sécurisé pour ton compte.
        </Text>

        <Text style={styles.label}>Nouveau mot de passe</Text>

        <TextInput
          style={styles.input}
          placeholder="Au moins 8 caractères"
          secureTextEntry
          autoCapitalize="none"
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.label}>Confirmer le mot de passe</Text>

        <TextInput
          style={styles.input}
          placeholder="Répète ton mot de passe"
          secureTextEntry
          autoCapitalize="none"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {message !== '' && (
          <Text
            style={[
              styles.message,
              hasError ? styles.error : styles.success,
            ]}
          >
            {message}
          </Text>
        )}

        <Pressable
          style={[
            styles.button,
            loading && styles.buttonDisabled,
          ]}
          onPress={handleUpdatePassword}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.buttonText}>
              Modifier mon mot de passe
            </Text>
          )}
        </Pressable>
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
    marginBottom: 20,
    color: colors.text,
  },
  message: {
    fontSize: 14,
    marginBottom: 18,
    lineHeight: 21,
  },
  error: {
    color: colors.failure,
  },
  success: {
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
    fontSize: 15,
    fontWeight: '700',
  },
});
