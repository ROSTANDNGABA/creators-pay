import { Badge, Button, DataTable, FilterBar, PageHeader } from '@/components/ui';
import { Flash } from '@/components/Flash';
import { formatDateTime } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { parseTableQuery, rangeFor } from '@/lib/table';
import { setSuspension } from '../actions';

type Row = { id: string; display_name: string | null; created_at: string; account_flags: { suspended_at: string | null } | { suspended_at: string | null }[] | null };

export default async function AccountsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(['admin']);
  const query = parseTableQuery(sp, ['created_at', 'display_name'], 'created_at');
  const [from, to] = rangeFor(query.page);
  let q = supabase.from('profiles').select('id, display_name, created_at, account_flags(suspended_at)', { count: 'exact' }).order(query.sort, { ascending: query.dir === 'asc' }).range(from, to);
  if (query.q) q = q.ilike('display_name', `%${query.q}%`);
  if (query.status === 'active') q = q.filter('account_flags.suspended_at', 'is', null);
  else if (query.status === 'suspended') q = q.filter('account_flags.suspended_at', 'not.is', null);
  const { data, count } = await q;
  const { error, done } = sp as { error?: string; done?: string };
  const suspended = (r: Row) => { const f = Array.isArray(r.account_flags) ? r.account_flags[0] : r.account_flags; return !!f?.suspended_at; };
  return (
    <>
      <PageHeader title="Comptes" />
      <Flash error={error} done={done} />
      <FilterBar action="/accounts" query={query} statuses={['active', 'suspended']} />
      <DataTable<Row & Record<string, unknown>>
        base="/accounts" query={query} total={count ?? 0} rows={(data as unknown as (Row & Record<string, unknown>)[]) ?? []}
        columns={[
          { key: 'display_name', label: 'Nom', sortable: true, render: (r) => r.display_name ?? '—' },
          { key: 'id', label: 'Identifiant', render: (r) => <code className="text-xs text-muted">{r.id.slice(0, 8)}</code> },
          { key: 'state', label: 'État', render: (r) => <Badge tone={suspended(r) ? 'failure' : 'success'}>{suspended(r) ? 'Suspendu' : 'Actif'}</Badge> },
          { key: 'created_at', label: 'Inscrit le', sortable: true, render: (r) => formatDateTime(r.created_at) },
          { key: 'actions', label: 'Actions', render: (r) => (
            <form action={setSuspension}>
              <input type="hidden" name="id" value={r.id} /><input type="hidden" name="suspended" value={suspended(r) ? 'false' : 'true'} /><input type="hidden" name="reason" value="Décision administrative" />
              <Button variant={suspended(r) ? 'secondary' : 'destructive'} type="submit">{suspended(r) ? 'Rétablir' : 'Suspendre'}</Button>
            </form>
          ) },
        ]}
      />
    </>
  );
}
