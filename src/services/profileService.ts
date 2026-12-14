import type { Profile } from '../types/database';
import { supabase } from './supabase';

export async function getMyProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateMyProfile(
  userId: string,
  updates: { display_name: string; bio: string }
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      display_name: updates.display_name.trim(),
      bio: updates.bio.trim() || null,
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateMyAvatar(userId: string, avatarUrl: string): Promise<void> {
  const { error } = await supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('id', userId);
  if (error) throw error;
}
