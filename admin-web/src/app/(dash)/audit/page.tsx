import { DataTable, FilterBar, PageHeader } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { parseTableQuery, rangeFor } from '@/lib/table';

type Row = { id: string; action: string; entity_type: string; entity_id: string | null; actor_id: string | null; details: unknown; created_at: string };

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(['admin']);
  const query = parseTableQuery(sp, ['created_at', 'action'], 'created_at');
  const [from, to] = rangeFor(query.page);
  let q = supabase.from('audit_logs').select('id, action, entity_type, entity_id, actor_id, details, created_at', { count: 'exact' }).order(query.sort, { ascending: query.dir === 'asc' }).range(from, to);
  if (query.q) q = q.ilike('action', `%${query.q}%`);
  const { data, count } = await q;
  return (
    <>
      <PageHeader title="Journal d’audit" />
      <FilterBar action="/audit" query={query} exportHref="/api/export/audit" />
      <DataTable<Row & Record<string, unknown>>
        base="/audit" query={query} total={count ?? 0} rows={(data as unknown as (Row & Record<string, unknown>)[]) ?? []}
        columns={[
          { key: 'created_at', label: 'Date', sortable: true, render: (r) => formatDateTime(r.created_at) },
          { key: 'action', label: 'Action', sortable: true },
          { key: 'entity_type', label: 'Objet' },
          { key: 'actor_id', label: 'Auteur', render: (r) => r.actor_id ? <code className="text-xs text-muted">{r.actor_id.slice(0, 8)}</code> : 'système' },
          { key: 'details', label: 'Détails', render: (r) => <code className="text-xs text-muted">{JSON.stringify(r.details)?.slice(0, 80)}</code> },
        ]}
      />
    </>
  );
}
