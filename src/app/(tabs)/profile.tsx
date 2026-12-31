import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { Icon, useToast } from '@/components/ui';
import { lightTab, TabAvatar, TabBadge, TabButton, TabDialog, TabEmpty, TabField, TabHeader, TabIconButton, TabMenuRow, TabPage, TabPanel, TabSkeleton } from '@/components/ui/LightUI';
import { useAuth } from '@/context/AuthContext';
import { type MyProfile, useMyProfile } from '@/features/useCreators';
import { formatDateFr } from '@/lib/dates';
import { updateMyAvatar, updateMyProfile } from '@/services/profileService';
import { pickAndUploadImage } from '@/services/storageService';
import { type } from '@/theme';

type CreatorBadge = { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral'; icon?: string };

export default function Profile() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user, signOut } = useAuth();
  const query = useMyProfile(user?.id);
  const profile = query.data?.profile ?? null;
  const creator = query.data?.creator ?? null;
  const fallbackName = typeof user?.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : '';

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  useEffect(() => {
    if (initialized || query.isLoading || query.data === undefined) return;
    // Préremplit les champs une seule fois quand les données du compte arrivent.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDisplayName(profile?.display_name ?? fallbackName);
    setBio(profile?.bio ?? '');
    setInitialized(true);
  }, [initialized, query.isLoading, query.data, profile, fallbackName]);

  const shownName = profile?.display_name ?? (fallbackName || 'Membre Creators Pay');
  const initials = shownName.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2);
  const creatorBadge: CreatorBadge = creator?.status === 'approved'
    ? { label: 'Créateur vérifié', tone: 'success', icon: 'verified' }
    : creator?.status === 'pending'
      ? { label: 'Demande en attente', tone: 'warning' }
      : creator?.status === 'rejected' || creator?.status === 'suspended'
        ? { label: creator.status === 'rejected' ? 'Demande refusée' : 'Compte créateur suspendu', tone: 'danger' }
        : { label: 'Membre', tone: 'neutral' };

  const originalName = profile?.display_name ?? fallbackName;
  const originalBio = profile?.bio ?? '';
  const canSave = initialized && (displayName.trim() !== originalName.trim() || bio.trim() !== originalBio.trim());

  async function handleChangeAvatar() {
    if (!user?.id || uploadingAvatar) return;
    try {
      setUploadingAvatar(true);
      const url = await pickAndUploadImage('avatars');
      if (!url) return;
      const updatedProfile = await updateMyAvatar(user.id, url);
      queryClient.setQueryData<MyProfile>(['my-profile', user.id], (current) => current
        ? { ...current, profile: updatedProfile }
        : current);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-profile', user.id] }),
        queryClient.invalidateQueries({ queryKey: ['creators'] }),
        queryClient.invalidateQueries({ queryKey: ['creator'] }),
      ]);
      toast.show('Photo de profil mise à jour.');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Photo non enregistrée.', 'danger');
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSave() {
    if (!user?.id) return;
    if (!displayName.trim()) {
      toast.show('Le nom affiché ne peut pas être vide.', 'danger');
      return;
    }
    try {
      setSaving(true);
      await updateMyProfile(user.id, { display_name: displayName, bio });
      await queryClient.invalidateQueries({ queryKey: ['my-profile', user.id] });
      toast.show('Profil mis à jour.');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Erreur lors de la sauvegarde.', 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    setConfirmSignOut(false);
    try {
      await signOut();
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Déconnexion impossible. Réessaie.', 'danger');
    }
  }

  const header = <TabHeader title="Mon profil" subtitle="Gérez votre compte et vos préférences." right={<TabIconButton name="notifications" label="Notifications" onPress={() => router.push('/notifications' as never)} />} />;

  if (query.isLoading) {
    return <TabPage>{header}<TabPanel style={styles.loadingProfile}><TabSkeleton width={82} height={82} /><TabSkeleton width="58%" height={18} /><TabSkeleton width="38%" height={16} /></TabPanel><TabSkeleton height={180} /><TabSkeleton height={250} /></TabPage>;
  }
  if (query.error) {
    return <TabPage>{header}<TabEmpty icon="person" title="Profil indisponible" message="Vérifiez votre connexion puis réessayez." action={<TabButton label="Réessayer" icon="refresh" variant="secondary" onPress={() => void query.refetch()} />} /></TabPage>;
  }

  return (
    <TabPage>
      {header}
      <TabPanel style={styles.identityCard}>
        <View style={styles.avatarWrap}>
          <Pressable onPress={handleChangeAvatar} disabled={uploadingAvatar} accessibilityRole="button" accessibilityLabel="Changer la photo de profil">
            <TabAvatar uri={profile?.avatar_url ?? user?.user_metadata?.avatar_url} initials={initials} size={88} />
          </Pressable>
          <Pressable onPress={handleChangeAvatar} disabled={uploadingAvatar} accessibilityRole="button" accessibilityLabel="Changer la photo de profil" style={styles.cameraButton}>
            <Icon name={uploadingAvatar ? 'progress_activity' : 'photo_camera'} size={15} color={lightTab.bg} />
          </Pressable>
        </View>
        <Text style={styles.profileName} numberOfLines={1}>{shownName}</Text>
        {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
        <TabBadge label={creatorBadge.label} tone={creatorBadge.tone} icon={creatorBadge.icon} />
        {profile?.created_at ? <Text style={styles.memberSince}>Membre depuis le {formatDateFr(profile.created_at)}</Text> : null}
      </TabPanel>

      <TabPanel style={styles.formCard}>
        <Text style={styles.sectionTitle}>Informations personnelles</Text>
        <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>Nom affiché</Text><TabField value={displayName} onChangeText={setDisplayName} placeholder="Ton nom ou pseudo" icon="person" autoCapitalize="words" /></View>
        <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>Biographie</Text><TabField value={bio} onChangeText={setBio} placeholder="Présente-toi en quelques mots…" multiline maxLength={240} /></View>
        <Text style={styles.characterCount}>{bio.length}/240</Text>
        <TabButton label="Enregistrer les modifications" icon="save" onPress={() => void handleSave()} loading={saving} disabled={!canSave} />
      </TabPanel>

      <View style={styles.menuSection}>
        <Text style={styles.sectionTitle}>Compte</Text>
        <TabPanel style={styles.menuCard}>
          {creator?.status === 'approved' ? <TabMenuRow icon="dashboard" label="Espace créateur" onPress={() => router.push('/(creator)/dashboard' as never)} /> : <TabMenuRow icon="rocket_launch" label={creator?.status === 'pending' ? 'Suivre ma demande' : 'Devenir créateur'} onPress={() => router.push('/become-creator' as never)} />}
          <TabMenuRow icon="tune" label="Préférences" onPress={() => router.push('/preferences' as never)} />
          <TabMenuRow icon="receipt_long" label="Historique des paiements" onPress={() => router.push('/history' as never)} />
          <TabMenuRow icon="info" label="À propos de Creators Pay" onPress={() => router.push('/about' as never)} />
        </TabPanel>
      </View>

      <TabButton label="Se déconnecter" icon="logout" variant="danger" onPress={() => setConfirmSignOut(true)} />
      <TabDialog
        visible={confirmSignOut}
        title="Se déconnecter ?"
        message="Votre session sera fermée sur cet appareil. Vous pourrez vous reconnecter à tout moment."
        onClose={() => setConfirmSignOut(false)}
        actions={<><TabButton label="Annuler" variant="secondary" style={styles.dialogButton} onPress={() => setConfirmSignOut(false)} /><TabButton label="Déconnexion" variant="danger" style={styles.dialogButton} onPress={() => void handleSignOut()} /></>}
      />
    </TabPage>
  );
}

const styles = StyleSheet.create({
  loadingProfile: { alignItems: 'center', minHeight: 200, justifyContent: 'center' },
  identityCard: { alignItems: 'center', paddingVertical: 24, gap: 9 },
  avatarWrap: { position: 'relative', marginBottom: 4 },
  cameraButton: { position: 'absolute', right: -3, bottom: -3, width: 31, height: 31, borderRadius: 16, backgroundColor: lightTab.black, borderWidth: 3, borderColor: lightTab.bg, alignItems: 'center', justifyContent: 'center' },
  profileName: { ...type.headlineSm, color: lightTab.ink, maxWidth: '100%' },
  email: { ...type.bodySm, color: lightTab.muted },
  memberSince: { ...type.bodySm, color: lightTab.muted },
  formCard: { gap: 14 },
  sectionTitle: { ...type.headlineSm, color: lightTab.ink },
  fieldGroup: { gap: 7 },
  fieldLabel: { ...type.labelMd, color: lightTab.body, paddingLeft: 3 },
  characterCount: { ...type.bodySm, color: lightTab.muted, textAlign: 'right', marginTop: -9 },
  menuSection: { gap: 10 },
  menuCard: { paddingVertical: 4, paddingHorizontal: 14 },
  dialogButton: { flex: 1, paddingHorizontal: 8 },
});
