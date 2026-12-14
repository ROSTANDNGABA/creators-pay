import { redirect } from 'next/navigation';
import { parseRole, type AdminRole } from './roles';
import { supabaseServer } from './supabase/server';

export async function requireRole(allowed: AdminRole[]) {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  const role = parseRole(data.user?.app_metadata?.role);
  if (!data.user) redirect('/login');
  if (!role || !allowed.includes(role)) redirect('/forbidden');
  return { supabase, user: data.user, role };
}
