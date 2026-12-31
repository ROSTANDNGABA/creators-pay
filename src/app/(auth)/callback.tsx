/**
 * (auth)/callback — deep link PKCE (confirmations e-mail, OAuth, recovery).
 * Flux repris À L'IDENTIQUE de l'écran original : code → exchangeCodeForSession,
 * hash web (access_token/refresh_token) → setSession, session déjà présente → /(tabs).
 * Anti double-exécution par ref « processed » (Strict Mode / re-renders).
 */
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { Button, Card, Icon, Screen } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/services/supabase';
import { alpha, palette, type } from '@/theme';

export default function AuthCallback() {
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

  const [message, setMessage] = useState('Vérification de votre demande...');
  const [hasError, setHasError] = useState(false);

  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;

    async function handleCallback() {
      if (error) {
        processed.current = true;
        setHasError(true);
        setMessage(error_description || 'Le lien est invalide ou expiré.');
        return;
      }

      if (code) {
        processed.current = true;

        setMessage('Validation de votre authentification...');

        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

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
      setMessage('Aucun code reçu. Le lien est peut-être expiré. Veuillez recommencer.');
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
  ]);

  return (
    <Screen scroll={false} glow="top" contentStyle={styles.content}>
      <Card level="default" radiusSize="cardLg" padding={24} style={styles.card}>
        <View
          style={[
            styles.iconPill,
            { backgroundColor: hasError ? alpha.danger12 : alpha.primary12 },
          ]}
        >
          <Icon
            name={hasError ? 'vpn_key_alert' : 'lock_clock'}
            size={30}
            color={hasError ? palette.danger : palette.primary}
          />
        </View>

        {!hasError ? <ActivityIndicator size="large" color={palette.primaryContainer} /> : null}

        <Text
          style={styles.message}
          accessibilityRole={hasError ? 'alert' : undefined}
        >
          {message}
        </Text>

        {hasError ? (
          <Button
            label="Retour à la connexion"
            variant="ghost"
            onPress={() => router.replace('/(auth)/login')}
          />
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center' },
  card: { gap: 14, alignItems: 'center' },
  iconPill: {
    width: 64,
    height: 64,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { ...type.bodyLg, color: palette.textPrimary, textAlign: 'center' },
});
