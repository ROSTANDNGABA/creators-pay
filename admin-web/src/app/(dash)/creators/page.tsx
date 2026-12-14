import { Badge, Button, Card, DataTable, FilterBar, PageHeader, inputClass, statusTone } from '@/components/ui';
import { Flash } from '@/components/Flash';
import { formatDateTime } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { PAGE_SIZE, parseTableQuery, rangeFor } from '@/lib/table';
import { reviewCreatorRequest, setCreatorStatus } from '../actions';

type Row = { id: string; username: string; status: string; created_at: string; profiles: { display_name: string | null } | null };
type Req = { id: string; user_id: string; motivation: string | null; portfolio_url: string | null; created_at: string };

export default async function CreatorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { supabase, role } = await requireRole(['admin', 'support']);
  const query = parseTableQuery(sp, ['created_at', 'username', 'status'], 'created_at');
  const [from, to] = rangeFor(query.page);
  let q = supabase.from('creators').select('id, username, status, created_at, profiles(display_name)', { count: 'exact' }).order(query.sort, { ascending: query.dir === 'asc' }).range(from, to);
  if (query.q) q = q.ilike('username', `%${query.q}%`);
  if (query.status) q = q.eq('status', query.status);
  const { data, count } = await q;
  const reqs = role === 'admin'
    ? ((await supabase.from('creator_requests').select('id, user_id, motivation, portfolio_url, created_at').eq('status', 'pending').order('created_at').limit(20)).data as Req[] | null) ?? []
    : [];
  const { error, done } = sp as { error?: string; done?: string };

  return (
    <>
      <PageHeader title="Créateurs" />
      <Flash error={error} done={done} />
      {reqs.length > 0 ? (
        <Card className="mb-6">
          <h2 className="mb-3 font-title text-lg font-bold">Demandes à traiter ({reqs.length})</h2>
          <ul className="flex flex-col gap-4">
            {reqs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3 last:border-0">
                <div className="max-w-xl text-sm">
                  <p className="text-muted">Reçue le {formatDateTime(r.created_at)}</p>
                  <p>{r.motivation ?? '—'}</p>
                  {r.portfolio_url ? <p className="text-primary">{r.portfolio_url}</p> : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <form action={reviewCreatorRequest}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value="approved" /><Button type="submit">Approuver</Button></form>
                  <form action={reviewCreatorRequest} className="flex gap-2"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value="rejected" /><input name="reason" placeholder="Motif" required className={`${inputClass} w-44`} /><Button variant="destructive" type="submit">Refuser</Button></form>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <FilterBar action="/creators" query={query} statuses={['pending', 'approved', 'rejected', 'suspended']} exportHref="/api/export/creators" />
      <DataTable<Row & Record<string, unknown>>
        base="/creators" query={query} total={count ?? 0}
        rows={(data as unknown as (Row & Record<string, unknown>)[]) ?? []}
        columns={[
          { key: 'username', label: 'Pseudo', sortable: true, render: (r) => `@${r.username}` },
          { key: 'name', label: 'Nom', render: (r) => r.profiles?.display_name ?? '—' },
          { key: 'status', label: 'Statut', sortable: true, render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
          { key: 'created_at', label: 'Créé le', sortable: true, render: (r) => formatDateTime(r.created_at) },
          { key: 'actions', label: 'Actions', render: (r) => role !== 'admin' ? null : (
            <form action={setCreatorStatus} className="flex gap-2">
              <input type="hidden" name="id" value={r.id} />
              {r.status === 'suspended'
                ? <><input type="hidden" name="status" value="approved" /><Button variant="secondary" type="submit">Réactiver</Button></>
                : r.status === 'approved' ? <><input type="hidden" name="status" value="suspended" /><input type="hidden" name="reason" value="Suspension administrative" /><Button variant="destructive" type="submit">Suspendre</Button></> : null}
            </form>
          ) },
        ]}
      />
      <span hidden>{PAGE_SIZE}</span>
    </>
  );
}
