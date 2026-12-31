import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, useToast } from '@/components/ui';
import { lightTab, TabButton, TabField, TabHeader, TabPanel, TabPage } from '@/components/ui/LightUI';
import { supabase } from '@/services/supabase';
import { type } from '@/theme';

export default function ResetPassword() {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError('');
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
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      toast.show('Mot de passe modifié avec succès.', 'success');
      setTimeout(() => router.replace('/(tabs)'), 600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de modifier le mot de passe.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <TabPage contentStyle={styles.page}>
      <TabHeader title="Nouveau mot de passe" subtitle="Choisis un mot de passe sécurisé pour protéger ton compte." />
      <TabPanel style={styles.form}>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Nouveau mot de passe</Text>
          <TabField value={password} onChangeText={setPassword} placeholder="Au moins 8 caractères" icon="lock" secureTextEntry={!showPassword} autoCapitalize="none" autoComplete="new-password" trailing={<Pressable onPress={() => setShowPassword((value) => !value)} accessibilityRole="button" accessibilityLabel={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}><Icon name={showPassword ? 'visibility_off' : 'visibility'} size={18} color={lightTab.muted} /></Pressable>} />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Confirmer le mot de passe</Text>
          <TabField value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Répète ton mot de passe" icon="lock" secureTextEntry={!showConfirm} autoCapitalize="none" autoComplete="new-password" returnKeyType="done" onSubmitEditing={() => void handleSubmit()} trailing={<Pressable onPress={() => setShowConfirm((value) => !value)} accessibilityRole="button" accessibilityLabel={showConfirm ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}><Icon name={showConfirm ? 'visibility_off' : 'visibility'} size={18} color={lightTab.muted} /></Pressable>} />
        </View>
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <TabButton label="Enregistrer le nouveau mot de passe" icon="lock_reset" loading={submitting} onPress={() => void handleSubmit()} />
      </TabPanel>
      <Link href="/(auth)/login" asChild><Pressable accessibilityRole="link" style={styles.footer}><Text style={styles.footerText}>Retour à la connexion</Text></Pressable></Link>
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
