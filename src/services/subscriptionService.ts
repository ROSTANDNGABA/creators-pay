import type { Payment, Subscription } from '../types/database';
import { supabase } from './supabase';

export async function getMySubscriptions(userId: string): Promise<Subscription[]> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*, offers(*, creators(id, username, profiles!creators_user_id_fkey(display_name, avatar_url)))')
    .eq('user_id', userId)
    .neq('status', 'pending')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Subscription[];
}

export type InitiateResult = {
  payment_id: string;
  provider_reference: string;
  amount_xaf: number;
  status: string;
  payment_url?: string | null;
};

export class PaymentInitError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
  }
}

/**
 * Demande l'initiation d'un paiement. La création de l'abonnement et la confirmation
 * sont réservées au serveur : cette fonction ne peut produire qu'un paiement « pending ».
 */
export async function initiateMobileMoneyPayment(payload: {
  offerId: string;
  phone: string;
  operator: 'mtn_momo' | 'orange_money';
  idempotencyKey?: string;
}): Promise<InitiateResult> {
  const { data, error } = await supabase.functions.invoke('initiate-payment', {
    body: { offer_id: payload.offerId, phone: payload.phone.trim(), operator: payload.operator },
    headers: payload.idempotencyKey ? { 'Idempotency-Key': payload.idempotencyKey } : undefined,
  });
  if (error) {
    // Le corps de l'erreur HTTP contient le message métier en français.
    let message = 'Le paiement n’a pas pu être lancé. Réessayez dans un instant.';
    let code: string | undefined;
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) message = body.error;
      code = body?.code;
    } catch {
      /* corps absent : message par défaut */
    }
    throw new PaymentInitError(message, code);
  }
  if (!data?.ok) throw new PaymentInitError(data?.error ?? 'Paiement refusé.', data?.code);
  return data as InitiateResult;
}

export async function getPaymentById(paymentId: string): Promise<Payment | null> {
  const { data, error } = await supabase.from('payments').select('*').eq('id', paymentId).maybeSingle();
  if (error) throw error;
  return data as Payment | null;
}

export type PaymentReceipt = {
  id: string;
  provider_reference: string | null;
  provider: string;
  amount_xaf: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  subscriptions: { offers: { name: string; creators: { username: string } | null } | null } | null;
};

export async function getMyPayments(userId: string): Promise<PaymentReceipt[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('id, provider_reference, provider, amount_xaf, status, paid_at, created_at, subscriptions(offers(name, creators(username)))')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as unknown as PaymentReceipt[];
}

/**
 * Reçu unitaire (jointures incluses) — remplace le chargement des 100 paiements
 * + find() de l'ancien écran reçu (fragile au-delà de 100 paiements et juste
 * après création, quand le cache n'est pas encore rafraîchi).
 */
export async function getPaymentReceiptById(paymentId: string): Promise<PaymentReceipt | null> {
  const { data, error } = await supabase
    .from('payments')
    .select('id, provider_reference, provider, amount_xaf, status, paid_at, created_at, subscriptions(offers(name, creators(username)))')
    .eq('id', paymentId)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as PaymentReceipt | null;
}
