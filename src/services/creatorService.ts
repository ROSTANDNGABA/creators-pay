import type { Creator, CreatorRequest } from '../types/database';
import { supabase } from './supabase';

export async function getMyCreatorProfile(userId: string): Promise<Creator | null> {
  const { data, error } = await supabase
    .from('creators')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getMyCreatorRequests(userId: string): Promise<CreatorRequest[]> {
  const { data, error } = await supabase
    .from('creator_requests')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function submitCreatorRequest(
  userId: string,
  payload: {
    username: string;
    description: string;
    motivation: string;
    portfolio_url?: string;
  }
): Promise<{ creator: Creator; request: CreatorRequest }> {
  const cleanUsername = payload.username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');

  if (cleanUsername.length < 3) {
    throw new Error("Le nom d'utilisateur doit contenir au moins 3 caractères alphanumériques.");
  }

  let creator = await getMyCreatorProfile(userId);

  if (!creator) {
    const { data: created, error: creatorError } = await supabase
      .from('creators')
      .insert({
        user_id: userId,
        username: cleanUsername,
        description: payload.description.trim() || null,
      })
      .select('*')
      .single();

    if (creatorError) {
      if (creatorError.code === '23505') {
        throw new Error("Ce nom d'utilisateur créateur est déjà pris.");
      }
      throw creatorError;
    }
    creator = created;
  }

  const { data: request, error: reqError } = await supabase
    .from('creator_requests')
    .insert({
      user_id: userId,
      motivation: payload.motivation.trim(),
      portfolio_url: payload.portfolio_url?.trim() || null,
    })
    .select('*')
    .single();

  if (reqError) throw reqError;
  if (!creator) throw new Error('Création du profil créateur impossible.');

  return { creator, request };
}

export async function getApprovedCreators(search?: string): Promise<Creator[]> {
  let query = supabase
    .from('creators')
    .select('*, profiles!creators_user_id_fkey(display_name, avatar_url, bio)')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    query = query.or(`username.ilike.${term},description.ilike.${term}`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Creator[];
}

export async function getCreatorById(creatorId: string): Promise<Creator | null> {
  const { data, error } = await supabase
    .from('creators')
    .select('*, profiles!creators_user_id_fkey(display_name, avatar_url, bio)')
    .eq('id', creatorId)
    .maybeSingle();

  if (error) throw error;
  return data as Creator | null;
}
