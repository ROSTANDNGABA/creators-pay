
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';
import { colors } from '@/theme';

export default function AuthCallbackScreen() {
  const router = useRouter();

  const {
    code,
    error,
    error_description,
    type,
  } = useLocalSearchParams<{
    code?: string;
    error?: string;
    error_description?: string;
    type?: string;
  }>();

  const { session, loading } = useAuth();

  const [message, setMessage] = useState(
    'Vérification de votre demande...'
  );
  const [hasError, setHasError] = useState(false);

  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;

    async function handleCallback() {
      if (error) {
        processed.current = true;
        setHasError(true);
        setMessage(
          error_description || 'Le lien est invalide ou expiré.'
        );
        return;
      }

      if (code) {
        processed.current = true;

        setMessage('Validation de votre authentification...');

        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {
          setHasError(true);
          setMessage(exchangeError.message);
          return;
        }

        if (type === 'recovery') {
          setMessage('Vérification réussie. Préparation du changement de mot de passe...');

          router.replace('/(auth)/reset-password');
          return;
        }

        setMessage('Authentification réussie !');
        router.replace('/(tabs)');
        return;
      }

      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.slice(1));
        const hashError = hashParams.get('error_description') || hashParams.get('error');
        if (hashError) {
          processed.current = true;
          setHasError(true);
          setMessage(hashError);
          return;
        }
        const access_token = hashParams.get('access_token');
        const refresh_token = hashParams.get('refresh_token');
        if (access_token && refresh_token) {
          processed.current = true;
          const { error: sessionError } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (sessionError) {
            setHasError(true);
            setMessage(sessionError.message);
            return;
          }
          router.replace('/(tabs)');
          return;
        }
      }

      if (loading) return;

      if (session) {
        processed.current = true;
        router.replace('/(tabs)');
        return;
      }

      processed.current = true;
      setHasError(true);
      setMessage(
        'Aucun code reçu. Le lien est peut-être expiré. Veuillez recommencer.'
      );
    }

    handleCallback().catch((err) => {
      processed.current = true;
      setHasError(true);
      setMessage(
        err instanceof Error
          ? err.message
          : 'Une erreur est survenue pendant la vérification.'
      );
    });
  }, [
    code,
    error,
    error_description,
    type,
    loading,
    session,
    router,
  ]);

  return (
    <View style={styles.container}>
      {!hasError && (
        <ActivityIndicator size="large" color={colors.primary} />
      )}

      <Text style={styles.message}>{message}</Text>

      {hasError && (
        <Text
          style={styles.link}
          onPress={() => router.replace('/(auth)/login')}
        >
          Retour à la connexion
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.bg,
  },
  message: {
    marginTop: 20,
    textAlign: 'center',
    fontSize: 16,
    color: colors.text,
  },
  link: {
    marginTop: 24,
    color: colors.primary,
    fontWeight: '600',
  },
});
