/**
 * features/useCreators — hooks du domaine créateurs.
 * queryKeys alignés : ['creators'], ['creator', id], ['my-profile', uid],
 * ['creator-requests', uid].
 */
import { useQuery } from '@tanstack/react-query';

import { getApprovedCreators, getCreatorById, getMyCreatorProfile, getMyCreatorRequests } from '@/services/creatorService';
import { getMyProfile } from '@/services/profileService';
import type { Creator, Profile } from '@/types/database';

export function useApprovedCreators() {
  return useQuery({ queryKey: ['creators'], queryFn: () => getApprovedCreators() });
}

export function useCreator(creatorId?: string) {
  return useQuery({
    queryKey: ['creator', creatorId ?? ''],
    queryFn: () => getCreatorById(creatorId as string),
    enabled: !!creatorId,
  });
}

export interface MyProfile {
  profile: Profile | null;
  creator: Creator | null;
}

/** Profil complet de l'utilisateur connecté (profile + créateur éventuel). */
export function useMyProfile(userId?: string) {
  return useQuery({
    queryKey: ['my-profile', userId ?? ''],
    queryFn: async (): Promise<MyProfile> => {
      const [profile, creator] = await Promise.all([
        getMyProfile(userId as string),
        getMyCreatorProfile(userId as string),
      ]);
      return { profile, creator };
    },
    enabled: !!userId,
  });
}

export function useMyCreatorRequests(userId?: string) {
  return useQuery({
    queryKey: ['creator-requests', userId ?? ''],
    queryFn: () => getMyCreatorRequests(userId as string),
    enabled: !!userId,
  });
}
