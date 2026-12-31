/**
 * Garde de navigation — refonte v1.0.3 : un non-connecté atterrit sur le
 * WELCOME (route racine '/', segment 'index') et non plus sur le login.
 * Autres règles inchangées vs code original : onboarding d'abord au premier
 * lancement, about/apropos publics, suspension, callback/reset-password privés,
 * canAccessCreatorArea réellement branchée par le layout (creator).
 */
// Routes publiques pour un non-connecté : groupe auth, onboarding, apropos/about,
// et la racine (le WELCOME vit sur '/' → segment 'index', ou segments vides au
// premier rendu). Le welcome est PUBLIC : on n'en délogie jamais un visiteur.
const PUBLIC_GROUPS = new Set(['(auth)', 'onboarding', 'apropos', 'about', 'index', '']);

export interface GuardInput {
  loggedIn: boolean;
  onboardingDone: boolean;
  suspended: boolean;
  explicitLogout?: boolean;
  segments: string[];
}

export function resolveRedirect({ loggedIn, onboardingDone, suspended, explicitLogout = false, segments }: GuardInput): string | null {
  const first = segments[0] ?? '';
  if (!loggedIn) {
    // Après une déconnexion demandée, ouvrir le formulaire de connexion plutôt que le welcome.
    if (explicitLogout) {
      return first === '(auth)' ? null : '/(auth)/login';
    }
    // Premier lancement : l'onboarding d'abord.
    if (!onboardingDone && first !== 'onboarding' && first !== 'index' && first !== '') return '/onboarding';
    // Visiteur sur une route privée (deep-link, tabs…) → welcome à la racine.
    if (!PUBLIC_GROUPS.has(first)) return '/';
    return null;
  }
  if (suspended) return first === 'suspended' ? null : '/suspended';
  if (first === 'suspended' || first === 'onboarding') return '/(tabs)';
  if (first === '(auth)' && segments[1] !== 'callback' && segments[1] !== 'reset-password') return '/(tabs)';
  return null;
}

export function canAccessCreatorArea(creatorStatus: string | null | undefined): boolean {
  return creatorStatus === 'approved';
}
