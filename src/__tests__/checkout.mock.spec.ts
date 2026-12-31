/**
 * Test du flux checkout MOQUÉ — simule le contrat de sécurité du paiement
 * sans Supabase ni React Native :
 *  - l'« Edge Function » initiate-payment est remplacée par un fake qui
 *    honore l'Idempotency-Key (même clé = même paiement, jamais doublé) ;
 *  - le webhook serveur fait passer le paiement à succeeded SEULEMENT côté
 *    « base » ;
 *  - le polling du client lit la base et applique resolvePaymentState :
 *    le client ne décide JAMAIS du succès ;
 *  - un retry régénère la clé (jamais la même initiation rejouée).
 */
import { describe, expect, it } from '@jest/globals';

import { POLL_INTERVAL_MS, resolvePaymentState } from '@/utils/payment';

type PaymentRow = { id: string; idempotency_key: string; status: string; provider_reference: string };

function makeBackend() {
  const db = new Map<string, PaymentRow>();
  let seq = 0;
  const edgeInitiatePayment = (body: { offer_id: string; phone: string; operator: string }, key: string) => {
    // Idempotence : la même clé renvoie TOUJOURS le même paiement.
    const existing = [...db.values()].find((p) => p.idempotency_key === key);
    if (existing) return existing;
    const row: PaymentRow = {
      id: `pay-${++seq}`,
      idempotency_key: key,
      status: 'pending', // le client ne peut créer que « pending »
      provider_reference: `CMP-${seq}`,
    };
    db.set(row.id, row);
    return row;
  };
  const webhookConfirms = (paymentId: string) => {
    const row = db.get(paymentId);
    if (row) row.status = 'succeeded'; // SEULE voie vers « succeeded »
  };
  const pollStatus = (paymentId: string) => db.get(paymentId)?.status ?? null;
  return { db, edgeInitiatePayment, webhookConfirms, pollStatus };
}

function fakeIdempotencyKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

describe('flux checkout moqué — sécurité de bout en bout', () => {
  it('initie pending ; même Idempotency-Key ne crée jamais de doublon', () => {
    const be = makeBackend();
    const key = fakeIdempotencyKey();
    const a = be.edgeInitiatePayment({ offer_id: 'o1', phone: '677123456', operator: 'mtn_momo' }, key);
    const b = be.edgeInitiatePayment({ offer_id: 'o1', phone: '677123456', operator: 'mtn_momo' }, key);
    expect(a.id).toBe(b.id);
    expect(a.status).toBe('pending');
    expect(be.db.size).toBe(1);
  });

  it('le succès n\'arrive QUE par le webhook serveur ; le polling le constate', () => {
    const be = makeBackend();
    const p = be.edgeInitiatePayment({ offer_id: 'o1', phone: '677123456', operator: 'orange_money' }, fakeIdempotencyKey());
    // Avant webhook : le client poll, la base dit pending → resolvePaymentState = pending.
    expect(resolvePaymentState(be.pollStatus(p.id), 5_000)).toBe('pending');
    // Webhook fournisseur (serveur) : la base passe à succeeded.
    be.webhookConfirms(p.id);
    // Le poll suivant du client constate le succès — il ne l'a pas décidé.
    expect(resolvePaymentState(be.pollStatus(p.id), 90_000)).toBe('succeeded');
  });

  it('timeout 120 s : expired côté client même si la base ne dit rien', () => {
    const be = makeBackend();
    const p = be.edgeInitiatePayment({ offer_id: 'o1', phone: '677123456', operator: 'mtn_momo' }, fakeIdempotencyKey());
    expect(resolvePaymentState(be.pollStatus(p.id), POLL_INTERVAL_MS * 40 + 50)).toBe('expired');
  });

  it('retry : clé régénérée → nouvelle initiation distincte (jamais rejouée)', () => {
    const be = makeBackend();
    const key1 = fakeIdempotencyKey();
    const first = be.edgeInitiatePayment({ offer_id: 'o1', phone: '677123456', operator: 'mtn_momo' }, key1);
    first.status = 'failed'; // échec serveur
    const key2 = fakeIdempotencyKey(); // le client RÉGÉNÈRE (checkout/[offerId].tsx → retry())
    expect(key2).not.toBe(key1);
    const second = be.edgeInitiatePayment({ offer_id: 'o1', phone: '677123456', operator: 'mtn_momo' }, key2);
    expect(second.id).not.toBe(first.id);
    expect(be.db.size).toBe(2);
  });

  it('deux clients différents → deux paiements distincts', () => {
    const be = makeBackend();
    const c1 = be.edgeInitiatePayment({ offer_id: 'o1', phone: '677000001', operator: 'mtn_momo' }, fakeIdempotencyKey());
    const c2 = be.edgeInitiatePayment({ offer_id: 'o1', phone: '677000002', operator: 'orange_money' }, fakeIdempotencyKey());
    expect(c1.id).not.toBe(c2.id);
  });
});
