import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { extractYouTubeVideoId, isValidYouTubeUrl } from '../src/utils/youtube';
import { daysLeft, formatXaf } from '../src/utils/format';
import { formatCmPhone, isValidCmPhone, normalizeCmPhone } from '../src/utils/phone';
import { isFinal, paymentStateLabel, resolvePaymentState } from '../src/utils/payment';
import { resolveRedirect } from '../src/utils/guard';
import { validateWithdrawal } from '../src/utils/withdrawal';
import { chartSeries } from '../src/utils/revenue';
import { buildReceiptText } from '../src/utils/receipt';

describe('YouTube (critère 1)', () => {
  const id = 'dQw4w9WgXcQ';
  it.each([
    `https://www.youtube.com/watch?v=${id}`, `https://youtube.com/watch?list=x&v=${id}&t=3`, `https://youtu.be/${id}?si=a`,
    `https://www.youtube.com/shorts/${id}`, `youtube.com/embed/${id}`, `https://m.youtube.com/watch?v=${id}`,
  ])('accepte %s', (u) => { expect(extractYouTubeVideoId(u)).toBe(id); expect(isValidYouTubeUrl(u)).toBe(true); });
  it.each(['', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/abc', 'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ', 'not a url'])('rejette %p', (u) => {
    expect(extractYouTubeVideoId(u)).toBeNull();
    expect(isValidYouTubeUrl(u)).toBe(false);
  });
});

describe('format XAF', () => {
  it('sépare les milliers et gère le négatif', () => {
    expect(formatXaf(4250)).toBe('4 250 XAF');
    expect(formatXaf(1234567)).toBe('1 234 567 XAF');
    expect(formatXaf(-750)).toBe('-750 XAF');
    expect(formatXaf(0)).toBe('0 XAF');
  });
  it('daysLeft', () => {
    const now = Date.UTC(2026, 0, 1);
    expect(daysLeft('2026-01-11T00:00:00Z', now)).toBe(10);
    expect(daysLeft('2025-12-01T00:00:00Z', now)).toBe(0);
    expect(daysLeft(null, now)).toBeNull();
  });
});

describe('numéro Mobile Money camerounais', () => {
  it.each(['677123456', '6 77 12 34 56', '+237677123456', '00237677123456', '237 699 00 00 03'])('valide %s', (n) => expect(isValidCmPhone(n)).toBe(true));
  it.each(['', '12345', '222123456', '67712345', '6771234567', '677abc456', '+33612345678'])('invalide %p', (n) => expect(isValidCmPhone(n)).toBe(false));
  it('normalise et formate', () => {
    expect(normalizeCmPhone('677 12 34 56')).toBe('237677123456');
    expect(formatCmPhone('677123456')).toBe('+237 6 77 12 34 56');
  });
});

describe('machine d’états du paiement côté client', () => {
  it('le succès ne vient que de la base', () => {
    expect(resolvePaymentState('succeeded', 0)).toBe('succeeded');
    expect(resolvePaymentState('pending', 1000)).toBe('pending');
    expect(resolvePaymentState(null, 1000)).toBe('pending');
  });
  it('expire après 120 s sans confirmation, jamais en succès', () => {
    expect(resolvePaymentState('pending', 120_000)).toBe('expired');
    expect(resolvePaymentState(undefined, 500_000)).toBe('expired');
  });
  it('états finaux et libellés', () => {
    expect(isFinal('pending')).toBe(false);
    expect(['succeeded', 'failed', 'cancelled', 'expired'].every((s) => isFinal(s as never))).toBe(true);
    expect(paymentStateLabel('cancelled')).toBe('Paiement annulé');
  });
});

describe('garde de navigation', () => {
  const base = { loggedIn: false, onboardingDone: true, suspended: false, segments: [] as string[] };
  it('non connecté => onboarding puis welcome public', () => {
    expect(resolveRedirect({ ...base, onboardingDone: false, segments: ['(tabs)'] })).toBe('/onboarding');
    expect(resolveRedirect({ ...base, segments: ['(tabs)'] })).toBe('/');
    expect(resolveRedirect({ ...base, segments: ['(auth)', 'login'] })).toBeNull();
  });
  it('connecté => quitte l’authentification', () => {
    expect(resolveRedirect({ ...base, loggedIn: true, segments: ['(auth)', 'login'] })).toBe('/(tabs)');
    expect(resolveRedirect({ ...base, loggedIn: true, segments: ['(tabs)'] })).toBeNull();
    expect(resolveRedirect({ ...base, loggedIn: true, segments: ['(auth)', 'reset-password'] })).toBeNull();
  });
  it('compte suspendu => écran bloquant partout', () => {
    expect(resolveRedirect({ ...base, loggedIn: true, suspended: true, segments: ['(tabs)'] })).toBe('/suspended');
    expect(resolveRedirect({ ...base, loggedIn: true, suspended: true, segments: ['checkout', 'x'] })).toBe('/suspended');
    expect(resolveRedirect({ ...base, loggedIn: true, suspended: true, segments: ['suspended'] })).toBeNull();
  });
});

describe('retrait', () => {
  const ok = { amount: '4000', operator: 'mtn_momo', phone: '699000003', available: 4250 };
  it('accepte une demande valide (4000 sur 4250)', () => expect(validateWithdrawal(ok)).toBeNull());
  it('refuse sous le minimum, au-dessus du solde, sans opérateur, mauvais numéro', () => {
    expect(validateWithdrawal({ ...ok, amount: '500' })).toMatch(/minimum/);
    expect(validateWithdrawal({ ...ok, amount: '5000' })).toMatch(/insuffisant/);
    expect(validateWithdrawal({ ...ok, operator: null })).toMatch(/Choisissez/);
    expect(validateWithdrawal({ ...ok, phone: '123' })).toMatch(/invalide/);
    expect(validateWithdrawal({ ...ok, amount: '12.5' })).toMatch(/valide/);
  });
});

describe('affichage des revenus', () => {
  it('convertit la série SQL sans recalcul', () => {
    const s = chartSeries([{ day: '2026-12-01', net_xaf: 4250 }, { day: '2026-12-02', net_xaf: 0 }]);
    expect(s).toEqual({ labels: ['01/12', '02/12'], values: [4250, 0], peakIndex: 0 });
  });
  it('reçu texte', () => {
    const t = buildReceiptText({ amount_xaf: 5000, status: 'succeeded', paid_at: '2026-12-13T10:00:00Z', created_at: '2026-12-13T09:59:00Z', provider_reference: 'CP-1', subscriptions: { offers: { name: 'Pass 30 jours', creators: { username: 'creator_a' } } } });
    expect(t).toContain(`Montant : 5\u202F000\u202FFCFA`);
    expect(t).toContain('Pass 30 jours (@creator_a)');
    expect(t).toContain('payé');
  });
});

describe('sécurité du bundle mobile (critère : aucune confirmation côté client)', () => {
  it("le code de l'application ne référence ni payment-webhook, ni mock-confirm, ni service_role", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const full = join(dir, name);
        return statSync(full).isDirectory() ? walk(full) : [full];
      });
    const offenders = walk('src')
      .filter((file) => /\.(ts|tsx|js|jsx)$/.test(file))
      .filter((file) =>
        /payment-webhook|mock-confirm|service_role|simulateMockPaymentWebhook/.test(readFileSync(file, 'utf8')),
      );
    expect(offenders).toEqual([]);
  });
});
