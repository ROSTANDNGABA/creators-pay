import { Badge, Button, DataTable, FilterBar, PageHeader, statusTone } from '@/components/ui';
import { Flash } from '@/components/Flash';
import { formatDateTime, formatXaf } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { parseTableQuery, rangeFor } from '@/lib/table';
import { simulatePayment } from '../actions';

type Row = { id: string; provider: string; provider_reference: string | null; amount_xaf: number; status: string; created_at: string };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { supabase, role } = await requireRole(['admin', 'finance']);
  const query = parseTableQuery(sp, ['created_at', 'amount_xaf', 'status'], 'created_at');
  const [from, to] = rangeFor(query.page);
  let q = supabase.from('payments').select('id, provider, provider_reference, amount_xaf, status, created_at', { count: 'exact' }).order(query.sort, { ascending: query.dir === 'asc' }).range(from, to);
  if (query.q) q = q.ilike('provider_reference', `%${query.q}%`);
  if (query.status) q = q.eq('status', query.status);
  const { data, count } = await q;
  const canSimulate = role === 'admin' && process.env.APP_ENV !== 'production' && !!process.env.MOCK_CONFIRM_SECRET;
  const { error, done } = sp as { error?: string; done?: string };
  return (
    <>
      <PageHeader title="Transactions" />
      <Flash error={error} done={done} />
      <FilterBar action="/transactions" query={query} statuses={['pending', 'succeeded', 'failed', 'cancelled']} exportHref="/api/export/payments" />
      <DataTable<Row & Record<string, unknown>>
        base="/transactions" query={query} total={count ?? 0} rows={(data as unknown as (Row & Record<string, unknown>)[]) ?? []}
        columns={[
          { key: 'provider_reference', label: 'Référence', render: (r) => r.provider_reference ?? '—' },
          { key: 'provider', label: 'Moyen' },
          { key: 'amount_xaf', label: 'Montant', sortable: true, figure: true, render: (r) => formatXaf(r.amount_xaf) },
          { key: 'status', label: 'Statut', sortable: true, render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
          { key: 'created_at', label: 'Date', sortable: true, render: (r) => formatDateTime(r.created_at) },
          ...(canSimulate ? [{ key: 'sim', label: 'Simuler (dev)', render: (r: Row) => r.status !== 'pending' || !r.provider_reference ? null : (
            <form action={simulatePayment} className="flex gap-2">
              <input type="hidden" name="ref" value={r.provider_reference} />
              <Button name="outcome" value="succeeded" variant="secondary" type="submit">Succès</Button>
              <Button name="outcome" value="failed" variant="destructive" type="submit">Échec</Button>
            </form>
          ) }] : []),
        ]}
      />
    </>
  );
}
