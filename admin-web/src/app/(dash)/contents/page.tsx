import { Badge, Button, DataTable, FilterBar, PageHeader, statusTone } from '@/components/ui';
import { Flash } from '@/components/Flash';
import { formatDateTime } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { parseTableQuery, rangeFor } from '@/lib/table';
import { moderateContent } from '../actions';

type Row = { id: string; title: string; status: string; access_type: string; created_at: string; creators: { username: string } | null };

export default async function ContentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { supabase, role } = await requireRole(['admin', 'support']);
  const query = parseTableQuery(sp, ['created_at', 'title', 'status', 'access_type'], 'created_at');
  const [from, to] = rangeFor(query.page);
  let q = supabase.from('contents').select('id, title, status, access_type, created_at, creators(username)', { count: 'exact' }).order(query.sort, { ascending: query.dir === 'asc' }).range(from, to);
  if (query.q) q = q.ilike('title', `%${query.q}%`);
  if (query.status) q = q.eq('status', query.status);
  const { data, count } = await q;
  const { error, done } = sp as { error?: string; done?: string };
  return (
    <>
      <PageHeader title="Contenus" />
      <Flash error={error} done={done} />
      <FilterBar action="/contents" query={query} statuses={['draft', 'pending_review', 'published', 'rejected', 'archived']} exportHref="/api/export/contents" />
      <DataTable<Row & Record<string, unknown>>
        base="/contents" query={query} total={count ?? 0} rows={(data as unknown as (Row & Record<string, unknown>)[]) ?? []}
        columns={[
          { key: 'title', label: 'Titre', sortable: true },
          { key: 'creator', label: 'Créateur', render: (r) => `@${r.creators?.username ?? '—'}` },
          { key: 'access_type', label: 'Accès', sortable: true, render: (r) => <Badge tone={r.access_type === 'free' ? 'success' : 'primary'}>{r.access_type === 'free' ? 'Gratuit' : 'Payant'}</Badge> },
          { key: 'status', label: 'Statut', sortable: true, render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
          { key: 'created_at', label: 'Créé le', sortable: true, render: (r) => formatDateTime(r.created_at) },
          { key: 'actions', label: 'Modération', render: (r) => role !== 'admin' ? null : (
            <form action={moderateContent} className="flex gap-2">
              <input type="hidden" name="id" value={r.id} />
              {r.status !== 'rejected' ? <><input type="hidden" name="status" value="rejected" /><input type="hidden" name="reason" value="Non conforme" /><Button variant="destructive" type="submit">Rejeter</Button></> : <><input type="hidden" name="status" value="published" /><Button variant="secondary" type="submit">Rétablir</Button></>}
            </form>
          ) },
        ]}
      />
    </>
  );
}
