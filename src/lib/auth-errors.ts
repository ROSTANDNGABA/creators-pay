/**
 * Mappings d'erreurs d'authentification (messages métier français).
 * Repris à l'identique des écrans auth originaux — mutualisés ici.
 */

export interface AuthErrorResult {
  message: string;
  /** « email not confirmed » → orienter vers l'écran OTP de confirmation. */
  needsVerification?: boolean;
}

export function formatAuthError(err: unknown): AuthErrorResult {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return { message: 'Adresse e-mail ou mot de passe incorrect.' };
  }
  if (lower.includes('email not confirmed')) {
    return {
      message: "Ton adresse e-mail n'est pas encore confirmée. Vérifie ta boîte de réception.",
      needsVerification: true,
    };
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return { message: 'Erreur réseau. Vérifie ta connexion internet et réessaie.' };
  }
  return { message: raw };
}

export function formatOtpError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('expired') || lower.includes('invalid')) {
    return 'Code OTP invalide ou expiré. Vérifie le code reçu ou demande un nouveau code.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Trop de tentatives. Patiente quelques instants avant de réessayer.';
  }
  return raw;
}
