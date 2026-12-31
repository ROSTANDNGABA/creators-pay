import { Badge, Button, DataTable, FilterBar, PageHeader, inputClass, statusTone } from '@/components/ui';
import { Flash } from '@/components/Flash';
import { formatDateTime, formatXaf } from '@/lib/format';
import { requireRole } from '@/lib/session';
import { parseTableQuery, rangeFor } from '@/lib/table';
import { processWithdrawal, processWithdrawalBatch } from '../actions';

type Row = { id: string; amount_xaf: number; payment_method: string; account_reference: string; status: string; created_at: string; creators: { username: string } | null };

export default async function PayoutsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(['admin', 'finance']);
  const query = parseTableQuery(sp, ['created_at', 'amount_xaf', 'status'], 'created_at');
  const [from, to] = rangeFor(query.page);
  let q = supabase.from('withdrawals').select('id, amount_xaf, payment_method, account_reference, status, created_at, creators(username)', { count: 'exact' }).order(query.sort, { ascending: query.dir === 'asc' }).range(from, to);
  if (query.q) q = q.or(`account_reference.ilike.%${query.q}%,payment_method.ilike.%${query.q}%,creators.username.ilike.%${query.q}%`);
  if (query.status) q = q.eq('status', query.status);
  const { data, count } = await q;
  const rows = (data as unknown as (Row & Record<string, unknown>)[]) ?? [];
  const pending = rows.filter((r) => r.status === 'pending');
  const { error, done } = sp as { error?: string; done?: string };
  return (
    <>
      <PageHeader title="Retraits" />
      <Flash error={error} done={done} />
      <FilterBar action="/payouts" query={query} statuses={['pending', 'approved', 'processing', 'paid', 'rejected']} exportHref="/api/export/withdrawals" />
      {pending.length > 0 ? (
        <form action={processWithdrawalBatch} className="mb-4 flex flex-wrap items-center gap-3">
          {pending.map((p) => <input key={p.id} type="hidden" name="ids" value={p.id} />)}
          <Button type="submit">Approuver les {pending.length} demandes en attente de cette page</Button>
        </form>
      ) : null}
      <DataTable<Row & Record<string, unknown>>
        base="/payouts" query={query} total={count ?? 0} rows={rows}
        columns={[
          { key: 'creator', label: 'Créateur', render: (r) => `@${r.creators?.username ?? '—'}` },
          { key: 'amount_xaf', label: 'Montant', sortable: true, figure: true, render: (r) => formatXaf(r.amount_xaf) },
          { key: 'payment_method', label: 'Moyen' },
          { key: 'account_reference', label: 'Numéro' },
          { key: 'status', label: 'Statut', sortable: true, render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
          { key: 'created_at', label: 'Demandé le', sortable: true, render: (r) => formatDateTime(r.created_at) },
          { key: 'actions', label: 'Actions', render: (r) => r.status === 'paid' || r.status === 'rejected' ? null : (
            <div className="flex flex-wrap gap-2">
              {r.status === 'pending' ? <form action={processWithdrawal}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="action" value="approve" /><Button variant="secondary" type="submit">Approuver</Button></form> : null}
              {r.status === 'approved' || r.status === 'processing' ? (
                <form action={processWithdrawal} className="flex gap-2"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="action" value="pay" /><input name="ref" placeholder="Réf. opérateur" className={`${inputClass} w-40`} /><Button type="submit">Marquer payé</Button></form>
              ) : null}
              <form action={processWithdrawal} className="flex gap-2"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="action" value="reject" /><input name="reason" placeholder="Motif" required className={`${inputClass} w-36`} /><Button variant="destructive" type="submit">Refuser</Button></form>
            </div>
          ) },
        ]}
      />
    </>
  );
}
