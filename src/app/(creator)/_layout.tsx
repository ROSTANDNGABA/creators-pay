
import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/context/AuthContext';
import { useSessionStore } from '@/store/session';
import { canAccessCreatorArea } from '@/utils/guard';

export default function CreatorLayout() {
  const { loading, user } = useAuth();
  const creator = useSessionStore((s) => s.creator);

  if (!loading && user && !canAccessCreatorArea(creator?.status)) {
    return <Redirect href="/become-creator" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
