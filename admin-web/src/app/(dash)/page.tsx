import { BarChart, Card, MetricCard, PageHeader } from '@/components/ui';
import { formatXaf } from '@/lib/format';
import { requireRole } from '@/lib/session';

type Dash = {
  ok: boolean; users: number; creators_approved: number; creators_pending: number; active_subscriptions: number;
  gross_xaf: number; commission_xaf: number; fees_xaf: number; pending_withdrawals: number; pending_withdrawals_xaf: number; open_reports: number;
  revenue_30d: { day: string; gross_xaf: number }[]; top_creators: { username: string; gross_xaf: number }[];
};

export default async function DashboardPage() {
  const { supabase } = await requireRole(['admin', 'finance']);
  const { data, error } = await supabase.rpc('admin_dashboard');
  const d = data as Dash | null;
  if (error || !d?.ok) return <p role="alert" className="text-failure">Tableau de bord indisponible.</p>;
  return (
    <>
      <PageHeader title="Tableau de bord" />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Volume brut" value={formatXaf(d.gross_xaf)} />
        <MetricCard label="Commissions" value={formatXaf(d.commission_xaf)} tone="success" />
        <MetricCard label="Abonnements actifs" value={String(d.active_subscriptions)} />
        <MetricCard label="Retraits en attente" value={`${d.pending_withdrawals} · ${formatXaf(d.pending_withdrawals_xaf)}`} />
        <MetricCard label="Utilisateurs" value={String(d.users)} />
        <MetricCard label="Créateurs actifs" value={String(d.creators_approved)} />
        <MetricCard label="Demandes créateur" value={String(d.creators_pending)} />
        <MetricCard label="Signalements ouverts" value={String(d.open_reports)} tone={d.open_reports > 0 ? 'failure' : undefined} />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2"><BarChart label="Volume brut, 30 derniers jours" data={d.revenue_30d.map((r) => ({ label: r.day.slice(5).split('-').reverse().join('/'), value: r.gross_xaf }))} /></Card>
        <Card>
          <p className="mb-3 text-sm text-muted">Top créateurs</p>
          {d.top_creators.length === 0 ? <p className="text-sm text-faint">Aucune vente.</p> : (
            <ol className="flex flex-col gap-2">{d.top_creators.map((c) => <li key={c.username} className="flex justify-between"><span>@{c.username}</span><span className="figure">{formatXaf(c.gross_xaf)}</span></li>)}</ol>
          )}
        </Card>
      </div>
    </>
  );
}
