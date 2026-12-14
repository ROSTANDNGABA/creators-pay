import { Badge, Button, DataTable, FilterBar, PageHeader, statusTone } from '@/components/ui';
import { Flash } from '@/components/Flash';
import { formatDateTime } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { parseTableQuery, rangeFor } from '@/lib/table';
import { moderateContent, reviewReport } from '../actions';

type Row = { id: string; reason: string; description: string | null; status: string; created_at: string; content_id: string | null; contents: { title: string } | null };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(['admin']);
  const query = parseTableQuery(sp, ['created_at', 'status', 'reason'], 'created_at');
  const [from, to] = rangeFor(query.page);
  let q = supabase.from('reports').select('id, reason, description, status, created_at, content_id, contents(title)', { count: 'exact' }).order(query.sort, { ascending: query.dir === 'asc' }).range(from, to);
  if (query.status) q = q.eq('status', query.status);
  const { data, count } = await q;
  const { error, done } = sp as { error?: string; done?: string };
  return (
    <>
      <PageHeader title="Signalements" />
      <Flash error={error} done={done} />
      <FilterBar action="/reports" query={query} statuses={['pending', 'reviewed', 'dismissed', 'actioned']} exportHref="/api/export/reports" />
      <DataTable<Row & Record<string, unknown>>
        base="/reports" query={query} total={count ?? 0} rows={(data as unknown as (Row & Record<string, unknown>)[]) ?? []}
        columns={[
          { key: 'content', label: 'Contenu', render: (r) => r.contents?.title ?? '—' },
          { key: 'reason', label: 'Motif', sortable: true },
          { key: 'description', label: 'Détails', render: (r) => r.description ?? '—' },
          { key: 'status', label: 'Statut', sortable: true, render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
          { key: 'created_at', label: 'Date', sortable: true, render: (r) => formatDateTime(r.created_at) },
          { key: 'actions', label: 'Actions', render: (r) => r.status !== 'pending' ? null : (
            <div className="flex gap-2">
              <form action={reviewReport}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="dismissed" /><Button variant="secondary" type="submit">Classer</Button></form>
              {r.content_id ? (
                <form action={async (f: FormData) => { 'use server'; await moderateContent(f); }}>
                  <input type="hidden" name="id" value={r.content_id} /><input type="hidden" name="status" value="rejected" /><input type="hidden" name="reason" value={`Signalement : ${r.reason}`} />
                  <Button variant="destructive" type="submit">Retirer le contenu</Button>
                </form>
              ) : null}
            </div>
          ) },
        ]}
      />
    </>
  );
}
