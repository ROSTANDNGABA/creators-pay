import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '@/components/ui';
import { pickAndUploadImage } from '../../services/storageService';
import { useAuth } from '../../context/AuthContext';
import { getMyCreatorProfile } from '../../services/creatorService';
import { getMyProfile, updateMyAvatar, updateMyProfile } from '../../services/profileService';
import type { Creator, Profile } from '../../types/database';
import { formatDateFr } from '../../utils/format';
import { colors, withAlpha } from '@/theme';

export default function ProfilScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [creator, setCreator] = useState<Creator | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [p, c] = await Promise.all([
        getMyProfile(user.id),
        getMyCreatorProfile(user.id),
      ]);
      setProfile(p);
      setCreator(c);
      setDisplayName(
        p?.display_name ??
          (typeof user.user_metadata?.display_name === 'string'
            ? user.user_metadata.display_name
            : '')
      );
      setBio(p?.bio ?? '');
    } catch (err) {
      setHasError(true);
      setMessage(
        err instanceof Error ? err.message : 'Impossible de charger le profil.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    // Chargement initial des données du profil : le setState se produit après l'attente réseau.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  async function handleSave() {
    if (!user?.id) return;
    setMessage('');
    setHasError(false);

    if (!displayName.trim()) {
      setHasError(true);
      setMessage('Le nom affiché ne peut pas être vide.');
      return;
    }

    try {
      setSaving(true);
      const updated = await updateMyProfile(user.id, {
        display_name: displayName,
        bio,
      });
      setProfile(updated);
      setMessage('Profil mis à jour.');
    } catch (err) {
      setHasError(true);
      setMessage(
        err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    await signOut();
  }

  const creatorStatusLabel =
    creator?.status === 'approved'
      ? 'Créateur vérifié'
      : creator?.status === 'pending'
      ? 'Demande en attente'
      : creator?.status === 'rejected'
      ? 'Demande refusée'
      : creator?.status === 'suspended'
      ? 'Compte créateur suspendu'
      : 'Utilisateur standard';

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Changer la photo de profil"
          style={[styles.avatar, { overflow: 'hidden', borderWidth: 2, borderColor: colors.primary }]}
          onPress={async () => {
            try {
              if (!user?.id) return;
              const url = await pickAndUploadImage('avatars');
              if (url) {
                await updateMyAvatar(user.id, url);
                setProfile((prev) => (prev ? { ...prev, avatar_url: url } : prev));
              }
            } catch (e) {
              setHasError(true);
              setMessage(e instanceof Error ? e.message : 'Photo non enregistrée.');
            }
          }}
        >
          {profile?.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={{ width: '100%', height: '100%' }} />
          ) : (
            <Ionicons name="person" size={40} color={colors.primary} />
          )}
        </Pressable>
        <Text style={styles.name}>{profile?.display_name || 'Utilisateur'}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{creatorStatusLabel}</Text>
        </View>
        {profile?.created_at && (
          <Text style={styles.memberSince}>
            Membre depuis le {formatDateFr(profile.created_at)}
          </Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Informations personnelles</Text>

        <Text style={styles.label}>Nom affiché</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Ton nom ou pseudo"
          placeholderTextColor={colors.textFaint}
        />

        <Text style={styles.label}>Biographie</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={bio}
          onChangeText={setBio}
          placeholder="Présente-toi en quelques mots..."
          placeholderTextColor={colors.textFaint}
          multiline
          numberOfLines={3}
        />

        {message !== '' && (
          <Text style={[styles.feedback, hasError ? styles.errorText : styles.successText]}>
            {message}
          </Text>
        )}

        <Pressable
          style={[styles.primaryButton, saving && styles.disabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.primaryButtonText}>Enregistrer les modifications</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Espace Créateur</Text>
        {creator?.status === 'approved' ? (
          <Pressable
            style={styles.menuRow}
            onPress={() => router.push('/(creator)/dashboard' as Href)}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
              <Text style={styles.menuText}>Ouvrir mon espace créateur</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
          </Pressable>
        ) : (
          <Pressable
            style={styles.menuRow}
            onPress={() => router.push('/creator-request' as Href)}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="videocam-outline" size={20} color={colors.primary} />
              <Text style={styles.menuText}>
                {creator?.status === 'pending'
                  ? 'Suivre ma demande créateur'
                  : 'Devenir créateur'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
          </Pressable>
        )}
      </View>

      <View style={styles.card}>
        <Pressable
          style={styles.menuRow}
          onPress={() => router.push('/preferences')}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="settings-outline" size={20} color={colors.textMuted} />
            <Text style={styles.menuText}>Préférences</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          style={styles.menuRow}
          onPress={() => router.push('/apropos')}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="information-circle-outline" size={20} color={colors.textMuted} />
            <Text style={styles.menuText}>À propos de Creators Pay</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </Pressable>
      </View>

      <View style={{ gap: 10 }}>
        <Button label="Notifications" variant="secondary" onPress={() => router.push('/notifications' as Href)} />
        <Button label="Historique des paiements" variant="secondary" onPress={() => router.push('/history' as Href)} />
      </View>

      <Pressable style={styles.logoutButton} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color={colors.failure} />
        <Text style={styles.logoutText}>Se déconnecter</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  headerCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: withAlpha(colors.primary, 0.12),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  email: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 4,
  },
  badge: {
    marginTop: 10,
    backgroundColor: withAlpha(colors.primary, 0.12),
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  memberSince: {
    marginTop: 8,
    fontSize: 12,
    color: colors.textFaint,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    marginBottom: 14,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  feedback: {
    fontSize: 14,
    marginBottom: 12,
  },
  errorText: {
    color: colors.failure,
  },
  successText: {
    color: colors.success,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.well,
    marginVertical: 8,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: withAlpha(colors.failure, 0.12),
    borderWidth: 1,
    borderColor: withAlpha(colors.failure, 0.3),
    borderRadius: 12,
    paddingVertical: 14,
  },
  logoutText: {
    color: colors.failure,
    fontSize: 15,
    fontWeight: '700',
  },
});
