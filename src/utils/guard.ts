// Garde de navigation : fonction pure, testée. Retourne la route de redirection ou null.
export type GuardInput = {
  loggedIn: boolean;
  onboardingDone: boolean;
  suspended: boolean;
  segments: string[]; // useSegments()
};

const PUBLIC_GROUPS = new Set(['(auth)', 'onboarding', 'apropos']);

export function resolveRedirect({ loggedIn, onboardingDone, suspended, segments }: GuardInput): string | null {
  const first = segments[0] ?? '';
  if (!loggedIn) {
    if (!onboardingDone && first !== 'onboarding') return '/onboarding';
    if (onboardingDone && !PUBLIC_GROUPS.has(first)) return '/(auth)/login';
    return null;
  }
  if (suspended) return first === 'suspended' ? null : '/suspended';
  if (first === 'suspended' || first === 'onboarding') return '/(tabs)';
  if (first === '(auth)' && segments[1] !== 'callback' && segments[1] !== 'reset-password') return '/(tabs)';
  return null;
}

/** Zone créateur : réservée aux créateurs approuvés. */
export function canAccessCreatorArea(creatorStatus: string | null | undefined): boolean {
  return creatorStatus === 'approved';
}
