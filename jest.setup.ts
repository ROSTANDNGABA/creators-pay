process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://localhost:54321';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-test-key';

/**
 * Les suites Jest ne doivent jamais instancier le vrai client Supabase :
 * son timer d'auto-rafraîchissement continue après le teardown et déclenche
 * des « Auto refresh tick failed » puis des require() sur un environnement
 * détruit. On fournit un client inertie avec la même surface que le service
 * réel (auth / from / rpc / functions / storage / channel).
 */
jest.mock('@/services/supabase', () => {
  const subscription = { unsubscribe: jest.fn() };
  const channel = {
    on: jest.fn().mockReturnThis(),
    subscribe: jest.fn().mockReturnThis(),
    unsubscribe: jest.fn(),
  };
  return {
    kvStorage: {
      getItem: jest.fn(async () => null),
      setItem: jest.fn(async () => undefined),
      removeItem: jest.fn(async () => undefined),
    },
    supabase: {
      auth: {
        getSession: jest.fn(async () => ({ data: { session: null }, error: null })),
        onAuthStateChange: jest.fn(() => ({ data: { subscription } })),
        signInWithPassword: jest.fn(),
        signUp: jest.fn(),
        signOut: jest.fn(),
        verifyOtp: jest.fn(),
        resend: jest.fn(),
        resetPasswordForEmail: jest.fn(),
        updateUser: jest.fn(),
        exchangeCodeForSession: jest.fn(),
      },
      from: jest.fn(),
      rpc: jest.fn(),
      channel: jest.fn(() => channel),
      functions: { invoke: jest.fn() },
      storage: { from: jest.fn() },
    },
  };
});
