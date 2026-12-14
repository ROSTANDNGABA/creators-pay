import { NextResponse, type NextRequest } from 'next/server';
import { toCsv } from '@/lib/csv';
import { parseRole } from '@/lib/roles';
import { supabaseServer } from '@/lib/supabase/server';

// Tables exportables, colonnes autorisées et rôles requis. La RLS s'applique en plus.
const EXPORTS: Record<string, { table: string; columns: string[]; roles: string[]; order: string }> = {
  payments: { table: 'payments', columns: ['id', 'provider', 'provider_reference', 'amount_xaf', 'status', 'paid_at', 'created_at'], roles: ['admin', 'finance'], order: 'created_at' },
  withdrawals: { table: 'withdrawals', columns: ['id', 'creator_id', 'amount_xaf', 'payment_method', 'status', 'created_at'], roles: ['admin', 'finance'], order: 'created_at' },
  creators: { table: 'creators', columns: ['id', 'username', 'status', 'created_at'], roles: ['admin', 'support'], order: 'created_at' },
  contents: { table: 'contents', columns: ['id', 'title', 'status', 'access_type', 'created_at'], roles: ['admin', 'support'], order: 'created_at' },
  reports: { table: 'reports', columns: ['id', 'reason', 'status', 'content_id', 'created_at'], roles: ['admin'], order: 'created_at' },
  audit: { table: 'audit_logs', columns: ['id', 'actor_id', 'action', 'entity_type', 'entity_id', 'created_at'], roles: ['admin'], order: 'created_at' },
};

export async function GET(_req: NextRequest, ctx: { params: Promise<{ table: string }> }) {
  const { table } = await ctx.params;
  const cfg = EXPORTS[table];
  if (!cfg) return NextResponse.json({ error: 'Export inconnu.' }, { status: 404 });
  const supabase = await supabaseServer();
  const { data: u } = await supabase.auth.getUser();
  const role = parseRole(u.user?.app_metadata?.role);
  if (!u.user || !role || !cfg.roles.includes(role)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  const { data, error } = await supabase.from(cfg.table).select(cfg.columns.join(',')).order(cfg.order, { ascending: false }).limit(5000);
  if (error) return NextResponse.json({ error: 'Export impossible.' }, { status: 500 });
  return new NextResponse(toCsv((data ?? []) as unknown as Record<string, unknown>[], cfg.columns), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${table}-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
