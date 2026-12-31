import { Link, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { lightTab, TabButton, TabField, TabHeader, TabPanel, TabPage } from '@/components/ui/LightUI';
import { formatOtpError } from '@/lib/auth-errors';
import { type } from '@/theme';

const EMAIL_OTP_LENGTH = 6;

export default function VerifyOtp() {
  const params = useLocalSearchParams<{ email?: string; mode?: 'signup' | 'recovery' }>();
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
    const timer = setTimeout(() => setCooldown((current) => current - 1), 1000);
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
    if (cleanCode.length !== EMAIL_OTP_LENGTH) {
      setHasError(true);
      setMessage(`Saisis le code à ${EMAIL_OTP_LENGTH} chiffres reçu par e-mail.`);
      return;
    }
    try {
      setLoading(true);
      await verifyEmailOtp(email, cleanCode, mode);
      router.replace(mode === 'recovery' ? '/(auth)/reset-password' : '/(tabs)');
    } catch (err) {
      setHasError(true);
      setMessage(formatOtpError(err));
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
    } catch (err) {
      setHasError(true);
      setMessage(formatOtpError(err));
    } finally {
      setResending(false);
    }
  }

  return (
    <TabPage contentStyle={styles.page}>
      <TabHeader title={mode === 'recovery' ? 'Code de récupération' : 'Vérifie ton adresse e-mail'} subtitle="Nous t’avons envoyé un code à 6 chiffres pour confirmer ton adresse." />
      <TabPanel style={styles.form}>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Adresse e-mail</Text>
          <TabField value={email} onChangeText={setEmail} placeholder="nom@exemple.com" icon="alternate_email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Code reçu par e-mail</Text>
          <TabField value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, EMAIL_OTP_LENGTH))} placeholder="123456" icon="password" keyboardType="number-pad" maxLength={EMAIL_OTP_LENGTH} returnKeyType="done" onSubmitEditing={() => void handleVerify()} />
        </View>
        {message ? <Text style={[styles.message, { color: hasError ? lightTab.danger : lightTab.success }]} accessibilityRole={hasError ? 'alert' : undefined}>{message}</Text> : null}
        <TabButton label="Valider le code" icon="check" loading={loading} onPress={() => void handleVerify()} />
        <TabButton label={cooldown > 0 ? `Renvoyer dans ${cooldown}s` : 'Renvoyer un nouveau code'} variant="secondary" loading={resending} disabled={cooldown > 0 || resending} onPress={() => void handleResend()} />
      </TabPanel>
      <Link href="/(auth)/login" asChild><Pressable accessibilityRole="link" style={styles.footer}><Text style={styles.footerText}>Retour à la connexion</Text></Pressable></Link>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 26, gap: 22 },
  form: { gap: 15, padding: 18 },
  fieldGroup: { gap: 7 },
  label: { ...type.labelMd, color: lightTab.body },
  message: { ...type.bodySm, paddingHorizontal: 3 },
  footer: { alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  footerText: { ...type.labelLg, color: lightTab.ink },
});
