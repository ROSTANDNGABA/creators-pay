
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import {
  AppHeader,
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Modal,
  Screen,
  Skeleton,
  useToast,
} from '@/components/ui';
import { useCreatorContents } from '@/features/useContents';
import { deleteCreatorContent, updateContentStatus } from '@/services/contentService';
import { useSessionStore } from '@/store/session';
import { formatDateFr } from '@/lib/dates';
import type { Content } from '@/types/database';
import { palette, type } from '@/theme';

export default function CreatorContentsScreen() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const creatorId = useSessionStore((s) => s.creator?.id);
  const contents = useCreatorContents(creatorId);

  const [deleting, setDeleting] = useState<Content | null>(null);
  const [busy, setBusy] = useState(false);

  
  useFocusEffect(
    useCallback(() => {
      void queryClient.invalidateQueries({ queryKey: ['creator-contents'] });
    }, [queryClient]),
  );

 
  async function togglePublish(item: Content) {
    const next = item.status === 'published' ? 'archived' : 'published';
    try {
      setBusy(true);
      await updateContentStatus(item.id, next);
      await queryClient.invalidateQueries({ queryKey: ['creator-contents'] });
    } catch {
      toast.show('Publication impossible. Réessayez.', 'danger');
    } finally {
      setBusy(false);
    }
  }


  async function confirmDelete() {
    if (!deleting || busy) return;
    try {
      setBusy(true);
      await deleteCreatorContent(deleting.id);
      await queryClient.invalidateQueries({ queryKey: ['creator-contents'] });
      toast.show('Contenu supprimé.');
    } catch {
      toast.show('Suppression impossible.', 'danger');
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  return (
    <Screen scroll>
      <AppHeader
        title="Mes contenus"
        right={
          <Pressable
            onPress={() => router.push('/(creator)/new-content' as never)}
            accessibilityRole="button"
            accessibilityLabel="Ajouter un contenu"
            style={styles.addBtn}
          >
            <Icon name="add" size={20} color={palette.onPrimaryContainer} />
          </Pressable>
        }
      />

      {contents.isLoading ? (
        <View style={styles.listCol}>
          <Skeleton height={110} rounded="card" />
          <Skeleton height={110} rounded="card" />
          <Skeleton height={110} rounded="card" />
        </View>
      ) : contents.error ? (
        <EmptyState
          icon="refresh"
          title="Contenus indisponibles"
          message="Vérifiez votre connexion puis réessayez."
          action={{ label: 'Réessayer', icon: 'refresh', onPress: () => void contents.refetch() }}
        />
      ) : (contents.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon="video_library"
          title="Aucun contenu pour le moment"
          message="Publie ta première masterclass YouTube pour commencer à encaisser."
          action={{ label: 'Ajouter un contenu', icon: 'add', onPress: () => router.push('/(creator)/new-content' as never) }}
        />
      ) : (
        <View style={styles.listCol}>
          {contents.data?.map((item) => (
            <Card key={item.id} level="default">
              <View style={styles.cardCol}>
                <View style={styles.cardHeadRow}>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Badge
                    label={item.access_type === 'paid' ? 'Payant' : 'Gratuit'}
                    tone={item.access_type === 'paid' ? 'primary' : 'success'}
                    icon={item.access_type === 'paid' ? 'lock' : 'check_circle'}
                  />
                </View>
                <Text style={styles.meta}>
                  Statut : {item.status} · {formatDateFr(item.created_at)}
                </Text>
                <View style={styles.actionsRow}>
                  <Button
                    label={item.status === 'published' ? 'Dépublier' : 'Publier'}
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onPress={() => void togglePublish(item)}
                  />
                  <Button
                    label="Supprimer"
                    size="sm"
                    variant="destructive"
                    icon="delete"
                    disabled={busy}
                    onPress={() => setDeleting(item)}
                  />
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}

      <Modal
        visible={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Supprimer ce contenu ?"
        icon="delete"
        actions={
          <>
            <Button
              label="Annuler"
              variant="ghost"
              size="md"
              style={styles.modalBtn}
              onPress={() => setDeleting(null)}
            />
            <Button
              label="Supprimer définitivement"
              variant="destructive"
              size="md"
              style={styles.modalBtn}
              loading={busy}
              onPress={() => void confirmDelete()}
            />
          </>
        }
      >
        <Text style={styles.modalBody}>
          « {deleting?.title} » sera retiré de la plateforme, ainsi que son lien YouTube et son
          accès. Cette action est définitive.
        </Text>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    backgroundColor: palette.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listCol: { gap: 12 },
  cardCol: { gap: 8 },
  cardHeadRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { ...type.labelLg, color: palette.textPrimary, flex: 1 },
  meta: { ...type.bodySm, color: palette.textTertiary },
  actionsRow: { flexDirection: 'row', gap: 10, paddingTop: 2 },
  modalBtn: { flex: 1 },
  modalBody: { ...type.bodyMd, color: palette.textSecondary },
});
