'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/session';

// Toute écriture passe par une RPC SQL qui revérifie le rôle et journalise dans audit_logs.
type Res = { ok?: boolean; error?: string } | null;

async function call(roles: ('admin' | 'finance' | 'support')[], fn: string, args: Record<string, unknown>, path: string) {
  const { supabase } = await requireRole(roles);
  const { data, error } = await supabase.rpc(fn, args);
  const res = (data ?? null) as Res;
  revalidatePath(path);
  const msg = error ? 'Opération impossible.' : res && res.ok === false ? res.error ?? 'Opération refusée.' : '';
  redirect(`${path}${msg ? `?error=${encodeURIComponent(msg)}` : '?done=1'}`);
}

const s = (f: FormData, k: string) => String(f.get(k) ?? '');

export async function reviewCreatorRequest(f: FormData) {
  await call(['admin'], 'review_creator_request', { p_request_id: s(f, 'id'), p_decision: s(f, 'decision'), p_rejection_reason: s(f, 'reason') || null }, '/creators');
}
export async function setCreatorStatus(f: FormData) {
  await call(['admin'], 'admin_set_creator_status', { p_creator_id: s(f, 'id'), p_status: s(f, 'status'), p_reason: s(f, 'reason') || null }, '/creators');
}
export async function moderateContent(f: FormData) {
  await call(['admin'], 'admin_moderate_content', { p_content_id: s(f, 'id'), p_status: s(f, 'status'), p_reason: s(f, 'reason') || null }, '/contents');
}
export async function reviewReport(f: FormData) {
  await call(['admin'], 'admin_review_report', { p_report_id: s(f, 'id'), p_status: s(f, 'status'), p_note: s(f, 'note') || null }, '/reports');
}
export async function processWithdrawal(f: FormData) {
  await call(['admin', 'finance'], 'process_withdrawal', { p_withdrawal_id: s(f, 'id'), p_action: s(f, 'action'), p_rejection_reason: s(f, 'reason') || null, p_provider_reference: s(f, 'ref') || null }, '/payouts');
}
export async function processWithdrawalBatch(f: FormData) {
  // Approbation groupée : une RPC par demande (chacune verrouille sa ligne et journalise).
  const ids = f.getAll('ids').map(String).filter(Boolean);
  const { supabase } = await requireRole(['admin', 'finance']);
  let failed = 0;
  for (const id of ids) {
    const { data, error } = await supabase.rpc('process_withdrawal', { p_withdrawal_id: id, p_action: 'approve', p_rejection_reason: null, p_provider_reference: null });
    if (error || (data as Res)?.ok === false) failed += 1;
  }
  revalidatePath('/payouts');
  redirect(`/payouts?${failed ? `error=${encodeURIComponent(`${failed} demande(s) non approuvée(s).`)}` : 'done=1'}`);
}
export async function saveCategory(f: FormData) {
  await call(['admin'], 'admin_save_category', { p_id: s(f, 'id') || null, p_name: s(f, 'name'), p_slug: s(f, 'slug'), p_description: s(f, 'description') || null, p_is_active: f.get('is_active') === 'on' }, '/categories');
}
export async function setSuspension(f: FormData) {
  await call(['admin'], 'admin_set_account_suspension', { p_user_id: s(f, 'id'), p_suspended: s(f, 'suspended') === 'true', p_reason: s(f, 'reason') || null }, '/accounts');
}
export async function saveSetting(f: FormData) {
  await call(['admin'], 'admin_set_setting', { p_key: s(f, 'key'), p_value: Number(s(f, 'value')) }, '/settings');
}

/** Confirmation simulée (développement) : jamais disponible si APP_ENV=production. Le secret reste côté serveur. */
export async function simulatePayment(f: FormData) {
  await requireRole(['admin']);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.MOCK_CONFIRM_SECRET;
  if (process.env.APP_ENV === 'production' || !secret || !base) redirect('/transactions?error=' + encodeURIComponent('Simulation indisponible dans cet environnement.'));
  const res = await fetch(`${base}/functions/v1/mock-confirm-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-mock-secret': secret, Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ provider_reference: s(f, 'ref'), outcome: s(f, 'outcome') }),
  });
  revalidatePath('/transactions');
  redirect(`/transactions?${res.ok ? 'done=1' : 'error=' + encodeURIComponent('La simulation a échoué.')}`);
}
