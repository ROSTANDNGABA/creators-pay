/**
 * Tests des fonctions pures de la refonte CREATORS PAY.
 * Runner : Jest — `npm test`
 * (aucune dépendance React Native : modules purs uniquement).
 *
 * Couvre : formatXaf/formatCount, dates, téléphone CM, YouTube ID,
 * machine à états du paiement (resolvePaymentState/isFinal — le client ne
 * décide JAMAIS du succès), garde de navigation, validation retrait.
 */
import { describe, expect, it } from '@jest/globals';

import { formatXaf, formatCount } from '@/lib/format';
import { formatDateFr, formatDateTimeFr, daysLeft } from '@/lib/dates';
import { normalizeCmPhone, isValidCmPhone, formatCmPhone } from '@/utils/phone';
import { extractYouTubeVideoId, isValidYouTubeUrl, getYouTubeThumbnailUrl } from '@/utils/youtube';
import { resolvePaymentState, isFinal, paymentStateLabel } from '@/utils/payment';
import { resolveRedirect } from '@/utils/guard';
import { validateWithdrawal, withdrawalTone } from '@/utils/withdrawal';

describe('formatXaf — formateur monétaire unique', () => {
  it('formate avec séparateur de milliers et suffixe FCFA par défaut', () => {
    expect(formatXaf(2500)).toBe(`2\u202F500\u202FFCFA`);
  });
  it('compact au-delà du millier et du million', () => {
    expect(formatXaf(1_840_000, { compact: true })).toBe(`1,8M\u202FFCFA`);
    expect(formatXaf(18_400, { compact: true })).toBe(`18,4K\u202FFCFA`);
    expect(formatXaf(900, { compact: true })).toBe(`900\u202FFCFA`);
  });
  it('suffixe masquable et signe', () => {
    expect(formatXaf(2500, { withSuffix: false })).toBe('2\u202F500');
    expect(formatXaf(-1200)).toBe('-1\u202F200\u202FFCFA');
  });
});

describe("formatCount — compteurs d'audience", () => {
  it('compacte 18400 → 18,4K', () => {
    expect(formatCount(18_400)).toBe('18,4K');
    expect(formatCount(1_250_000)).toBe('1,3M');
    expect(formatCount(42)).toBe('42');
  });
});

describe('dates fr', () => {
  it('rend — sur valeurs nulles ou invalides', () => {
    expect(formatDateFr(null)).toBe('—');
    expect(formatDateTimeFr(undefined)).toBe('—');
    expect(formatDateFr('pas-une-date')).toBe('—');
  });
  it('daysLeft borne à 0 et rend null sans date', () => {
    expect(daysLeft(null)).toBeNull();
    const future = new Date(Date.now() + 3 * 86_400_000).toISOString();
    expect(daysLeft(future)).toBe(3);
    const past = new Date(Date.now() - 86_400_000).toISOString();
    expect(daysLeft(past)).toBe(0);
  });
});

describe('téléphone Cameroun', () => {
  it('normalise 9 chiffres commençant par 6 → 237XXXXXXXXX', () => {
    expect(normalizeCmPhone('6 77 12 34 56')).toBe('237677123456');
    expect(normalizeCmPhone('237677123456')).toBe('237677123456');
  });
  it('rejette les numéros invalides', () => {
    expect(normalizeCmPhone('577123456')).toBeNull();
    expect(normalizeCmPhone('12345')).toBeNull();
    expect(isValidCmPhone('677 12 34 56')).toBe(true);
    expect(isValidCmPhone('07 00 00 00')).toBe(false);
  });
  it('formatte lisiblement', () => {
    expect(formatCmPhone('677123456')).toContain('6 77');
  });
});

describe('extractYouTubeVideoId', () => {
  it('extrait des URL watch/shorts/youtu.be', () => {
    expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=42')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });
  it('rejette les URL non-YouTube', () => {
    expect(extractYouTubeVideoId('https://vimeo.com/123456')).toBeNull();
    expect(isValidYouTubeUrl('nimporte quoi')).toBe(false);
    expect(getYouTubeThumbnailUrl('abc')).toContain('img.youtube.com/vi/abc/');
  });
});

describe('machine à états du paiement — le succès vient du serveur uniquement', () => {
  it('pending tant que la base ne dit rien de final', () => {
    expect(resolvePaymentState(null, 1_000)).toBe('pending');
    expect(resolvePaymentState('pending', 60_000)).toBe('pending');
  });
  it('succeeded/failed/cancelled font foi (DB décide)', () => {
    expect(resolvePaymentState('succeeded', 0)).toBe('succeeded');
    expect(resolvePaymentState('failed', 10)).toBe('failed');
    expect(resolvePaymentState('cancelled', 10)).toBe('cancelled');
  });
  it('expired est purement client (timeout 120 s)', () => {
    expect(resolvePaymentState('pending', 120_000)).toBe('expired');
    expect(resolvePaymentState(null, 120_001)).toBe('expired');
  });
  it('isFinal : tout sauf pending ; libellés français', () => {
    expect(isFinal('pending')).toBe(false);
    expect(isFinal('expired')).toBe(true);
    expect(paymentStateLabel('succeeded')).toBe('Paiement confirmé');
    expect(paymentStateLabel('expired')).toBe('Délai dépassé');
  });
});

describe('resolveRedirect — garde de navigation', () => {
  const seg = (s: string[]) => s as string[];
  it('non connecté sans onboarding → onboarding', () => {
    expect(resolveRedirect({ loggedIn: false, onboardingDone: false, suspended: false, segments: seg(['(tabs)']) })).toBe('/onboarding');
  });
  it('non connecté avec onboarding → welcome (/) sauf groupes publics', () => {
    expect(resolveRedirect({ loggedIn: false, onboardingDone: true, suspended: false, segments: seg(['(tabs)']) })).toBe('/');
    expect(resolveRedirect({ loggedIn: false, onboardingDone: true, suspended: false, segments: seg(['about']) })).toBeNull();
    expect(resolveRedirect({ loggedIn: false, onboardingDone: true, suspended: false, segments: seg(['apropos']) })).toBeNull();
  });
  it('le welcome (racine) est public : un non-connecté y reste', () => {
    expect(resolveRedirect({ loggedIn: false, onboardingDone: true, suspended: false, segments: seg(['index']) })).toBeNull();
    expect(resolveRedirect({ loggedIn: false, onboardingDone: true, suspended: false, segments: seg([]) })).toBeNull();
  });
  it('suspendu → /suspended, une fois dessus on reste', () => {
    expect(resolveRedirect({ loggedIn: true, onboardingDone: true, suspended: true, segments: seg(['(tabs)']) })).toBe('/suspended');
    expect(resolveRedirect({ loggedIn: true, onboardingDone: true, suspended: true, segments: seg(['suspended']) })).toBeNull();
  });
  it('connecté sur zone auth → tabs, sauf callback/reset-password', () => {
    expect(resolveRedirect({ loggedIn: true, onboardingDone: true, suspended: false, segments: seg(['(auth)', 'login']) })).toBe('/(tabs)');
    expect(resolveRedirect({ loggedIn: true, onboardingDone: true, suspended: false, segments: seg(['(auth)', 'callback']) })).toBeNull();
    expect(resolveRedirect({ loggedIn: true, onboardingDone: true, suspended: false, segments: seg(['(auth)', 'reset-password']) })).toBeNull();
  });
});

describe('validateWithdrawal — contraintes client (confort ; SQL fait foi)', () => {
  const base = { amount: '5000', operator: 'mtn_momo', phone: '677123456', available: 10_000 };
  it('valide un cas nominal', () => {
    expect(validateWithdrawal(base)).toBeNull();
  });
  it('rejette opérateur manquant, mauvais numéro, montant invalide', () => {
    expect(validateWithdrawal({ ...base, operator: null })).toContain('MTN');
    expect(validateWithdrawal({ ...base, phone: '123' })).toContain('invalide');
    expect(validateWithdrawal({ ...base, amount: 'abc' })).toContain('montant');
  });
  it('plafonne au minimum 1 000 XAF et au solde disponible', () => {
    expect(validateWithdrawal({ ...base, amount: '500' })).toContain('1 000');
    expect(validateWithdrawal({ ...base, amount: '999999' })).toContain('insuffisant');
  });
  it('tones badge du nouveau kit', () => {
    expect(withdrawalTone('paid')).toBe('success');
    expect(withdrawalTone('rejected')).toBe('danger');
    expect(withdrawalTone('pending')).toBe('warning');
  });
});
