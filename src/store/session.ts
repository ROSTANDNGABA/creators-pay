import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';

export type AppRole = 'user' | 'admin' | 'support' | 'finance';
export type CreatorState = { id: string; status: 'pending' | 'approved' | 'rejected' | 'suspended' } | null;

type SessionState = {
  session: Session | null;
  role: AppRole;
  creator: CreatorState;
  suspended: boolean;
  explicitLogout: boolean;
  onboardingDone: boolean;
  loading: boolean;
  setSession: (s: Session | null) => void;
  setProfileInfo: (p: { creator: CreatorState; suspended: boolean }) => void;
  setExplicitLogout: (v: boolean) => void;
  setOnboardingDone: (v: boolean) => void;
  setLoading: (v: boolean) => void;
  reset: () => void;
};

export function roleFromSession(s: Session | null): AppRole {
  const r = (s?.user?.app_metadata as { role?: string } | undefined)?.role;
  return r === 'admin' || r === 'support' || r === 'finance' ? r : 'user';
}

export const useSessionStore = create<SessionState>((set) => ({
  session: null,
  role: 'user',
  creator: null,
  suspended: false,
  explicitLogout: false,
  onboardingDone: false,
  loading: true,
  setSession: (session) => set({ session, role: roleFromSession(session), ...(session ? { explicitLogout: false } : {}) }),
  setProfileInfo: ({ creator, suspended }) => set({ creator, suspended }),
  setExplicitLogout: (explicitLogout) => set({ explicitLogout }),
  setOnboardingDone: (onboardingDone) => set({ onboardingDone }),
  setLoading: (loading) => set({ loading }),
  reset: () => set({ session: null, role: 'user', creator: null, suspended: false }),
}));
