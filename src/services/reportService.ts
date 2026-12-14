import { supabase } from './supabase';

export async function submitReport(p: { contentId: string; creatorId: string; reason: string; description?: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, error: 'Connexion requise.' };
  const { error } = await supabase.from('reports').insert({
    reporter_id: u.user.id,
    content_id: p.contentId,
    creator_id: p.creatorId,
    reason: p.reason,
    description: p.description?.trim() || null,
  });
  return error ? { ok: false, error: 'Signalement impossible pour le moment.' } : { ok: true };
}
