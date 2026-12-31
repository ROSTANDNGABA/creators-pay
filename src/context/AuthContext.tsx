import type { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, ReactNode, useCallback, useContext, useEffect } from 'react';
import { Platform } from 'react-native';
import { kvStorage, supabase } from '../services/supabase';
import { useSessionStore } from '../store/session';

type AuthContextType = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
    phone?: string,
    intendedRole?: 'subscriber' | 'creator'
  ) => Promise<void>;
  verifyEmailOtp: (email: string, token: string, type?: 'signup' | 'recovery') => Promise<void>;
  resendEmailOtp: (email: string, type?: 'signup' | 'recovery') => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const ONBOARDING_KEY = 'cp_onboarding_done';

function getAuthRedirectUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.origin}/callback`;
  return Linking.createURL('callback');
}

export async function markOnboardingDone() {
  await kvStorage.setItem(ONBOARDING_KEY, '1');
  useSessionStore.getState().setOnboardingDone(true);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { session, loading, setSession, setLoading, setProfileInfo, setOnboardingDone, reset } = useSessionStore();

  const refreshProfile = useCallback(async () => {
    const current = useSessionStore.getState().session;
    if (!current) return;
    const uid = current.user.id;
    const [creatorRes, flagRes] = await Promise.all([
      supabase.from('creators').select('id, status').eq('user_id', uid).maybeSingle(),
      supabase.from('account_flags').select('suspended_at').eq('user_id', uid).maybeSingle(),
    ]);
    // An unavailable suspension table must not block creator/profile refresh.
    if (creatorRes.error) return;
    const creator = creatorRes.data ? { id: creatorRes.data.id as string, status: creatorRes.data.status as 'pending' | 'approved' | 'rejected' | 'suspended' } : null;
    const suspended = flagRes.error
      ? useSessionStore.getState().suspended
      : !!flagRes.data?.suspended_at;
    setProfileInfo({ creator, suspended });
  }, [setProfileInfo]);

  useEffect(() => {
    let mounted = true;
    const timeout = setTimeout(() => mounted && setLoading(false), 10000);

    (async () => {
      try {
        setOnboardingDone((await kvStorage.getItem(ONBOARDING_KEY)) === '1');
        const { data } = await supabase.auth.getSession();
        if (mounted) setSession(data.session);
        if (data.session) await refreshProfile();
      } catch {
        /* session absente ou corrompue : l'utilisateur sera renvoyé vers la connexion */
      } finally {
        if (mounted) {
          setLoading(false);
          clearTimeout(timeout);
        }
      }
    })();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!mounted) return;
      setSession(next);
      if (!next) reset();
      else void refreshProfile();
    });
    return () => {
      mounted = false;
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [refreshProfile, reset, setLoading, setOnboardingDone, setSession]);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }

  async function signUp(
    email: string,
    password: string,
    displayName: string,
    phone?: string,
    intendedRole?: 'subscriber' | 'creator'
  ) {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          display_name: displayName.trim(),
          ...(phone ? { phone: phone.trim() } : {}),
          // intended_role : simple métadonnée d'intention (segmentation marketing / stats).
          // AUCUN effet métier : le rôle réel est toujours résolu côté serveur plus tard.
          ...(intendedRole ? { intended_role: intendedRole } : {}),
        },
        emailRedirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) throw error;
  }

  async function signOut() {
    useSessionStore.getState().setExplicitLogout(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      useSessionStore.getState().setExplicitLogout(false);
      throw error;
    }
    reset();
  }

  async function resetPassword(email: string) {
    const base = getAuthRedirectUrl();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${base}${base.includes('?') ? '&' : '?'}type=recovery`,
    });
    if (error) throw error;
  }

  async function verifyEmailOtp(
    email: string,
    token: string,
    type: 'signup' | 'recovery' = 'signup'
  ) {
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type,
    });
    if (error) throw error;
  }

  async function resendEmailOtp(
    email: string,
    type: 'signup' | 'recovery' = 'signup'
  ) {
    if (type === 'recovery') {
      await resetPassword(email);
      return;
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
    });
    if (error) throw error;
  }

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, signIn, signUp, verifyEmailOtp, resendEmailOtp, signOut, resetPassword, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider.');
  return ctx;
}
