import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useToast } from '@/components/ui';
import { lightTab, TabButton, TabField, TabHeader, TabPanel, TabPage } from '@/components/ui/LightUI';
import { useAuth } from '@/context/AuthContext';
import { type } from '@/theme';

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError('');
    if (!email.trim()) {
      setError('Saisis ton adresse e-mail.');
      return;
    }
    try {
      setSubmitting(true);
      await resetPassword(email.trim());
      toast.show('Un code vient d’être envoyé à ton adresse e-mail.', 'success');
      router.push({ pathname: '/(auth)/verify-otp', params: { email: email.trim(), mode: 'recovery' } } as never);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’envoyer la demande.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <TabPage contentStyle={styles.page}>
      <TabHeader title="Mot de passe oublié ?" subtitle="Saisis ton adresse e-mail pour recevoir un code de réinitialisation." />
      <TabPanel style={styles.form}>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Adresse e-mail</Text>
          <TabField value={email} onChangeText={setEmail} placeholder="nom@gmail.com" icon="alternate_email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" returnKeyType="send" onSubmitEditing={() => void handleSubmit()} />
        </View>
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <TabButton label="Envoyer les instructions" icon="arrow_forward" loading={submitting} onPress={() => void handleSubmit()} />
      </TabPanel>
      <Link href="/(auth)/login" asChild>
        <Pressable accessibilityRole="link" style={styles.footer}><Text style={styles.footerText}>Retour à la connexion</Text></Pressable>
      </Link>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 26, gap: 22 },
  form: { gap: 16, padding: 18 },
  fieldGroup: { gap: 7 },
  label: { ...type.labelMd, color: lightTab.body },
  error: { ...type.bodySm, color: lightTab.danger },
  footer: { alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  footerText: { ...type.labelLg, color: lightTab.ink },
});
