import type { CreatorWallet, Transaction, Withdrawal } from '../types/database';
import { supabase } from './supabase';

export type CreatorDashboard = {
  ok: boolean;
  error?: string;
  wallet: { available_xaf: number; pending_xaf: number };
  totals: { gross_xaf: number; commission_xaf: number; fees_xaf: number; net_xaf: number };
  withdrawn_xaf: number;
  active_subscribers: number;
  series_30d: { day: string; net_xaf: number }[];
};

/** Tous les calculs (brut, commission, net, série) viennent du SQL : aucun calcul financier côté client. */
export async function getCreatorDashboard(): Promise<CreatorDashboard> {
  const { data, error } = await supabase.rpc('creator_dashboard');
  if (error) throw error;
  return data as CreatorDashboard;
}

export async function getCreatorWallet(creatorId: string): Promise<CreatorWallet | null> {
  const { data, error } = await supabase.from('creator_wallets').select('*').eq('creator_id', creatorId).maybeSingle();
  if (error) throw error;
  return data as CreatorWallet | null;
}

export async function getCreatorTransactions(creatorId: string): Promise<Transaction[]> {
  const { data, error } = await supabase.from('transactions').select('*').eq('creator_id', creatorId).order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []) as Transaction[];
}

export async function getCreatorWithdrawals(creatorId: string): Promise<Withdrawal[]> {
  const { data, error } = await supabase.from('withdrawals').select('*').eq('creator_id', creatorId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Withdrawal[];
}

export async function requestWithdrawal(payload: {
  amount_xaf: number;
  payment_method: 'mtn_momo' | 'orange_money';
  account_reference: string;
}): Promise<{ ok: boolean; withdrawal_id?: string; error?: string; code?: string }> {
  const { data, error } = await supabase.rpc('request_creator_withdrawal', {
    p_amount_xaf: payload.amount_xaf,
    p_payment_method: payload.payment_method,
    p_account_reference: payload.account_reference.trim(),
  });
  if (error) throw error;
  return data as { ok: boolean; withdrawal_id?: string; error?: string; code?: string };
}
