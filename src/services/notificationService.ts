import type { AppNotification } from '../types/database';
import { supabase } from './supabase';

export async function getMyNotifications(): Promise<AppNotification[]> {
  const { data, error } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []) as AppNotification[];
}

export async function markNotificationRead(id: string): Promise<void> {
  await supabase.from('notifications').update({ is_read: true, read_at: new Date().toISOString() }).eq('id', id);
}
