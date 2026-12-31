import Link from 'next/link';
import { BarChart, Badge, Card, MetricCard, PageHeader } from '@/components/ui';
import { formatXaf } from '@/lib/format';
import { requireRole } from '@/lib/session';

type RevenueDay = { day: string; gross_xaf: number };
type Creator = { username: string | null; gross_xaf: number };
type Dashboard = {
  ok: boolean;
  error?: string;
  users: number;
  creators_approved: number;
  creators_pending: number;
  active_subscriptions: number;
  gross_xaf: number;
  commission_xaf: number;
  fees_xaf: number;
  pending_withdrawals: number;
  pending_withdrawals_xaf: number;
  open_reports: number;
  revenue_30d: RevenueDay[];
  top_creators: Creator[];
};

function countLabel(value: number) {
  return new Intl.NumberFormat('fr-FR').format(value ?? 0);
}

function sixPeriodBuckets(days: RevenueDay[] = []) {
  const buckets = Array.from({ length: 6 }, (_, index) => ({ label: '', value: 0, first: '', last: '' }));
  days.forEach((day, index) => {
    const bucket = buckets[Math.min(Math.floor(index / 5), 5)];
    bucket.value += Number(day.gross_xaf) || 0;
    if (!bucket.first) bucket.first = day.day;
    bucket.last = day.day;
  });

  return buckets.map((bucket) => {
    const start = bucket.first ? new Date(`${bucket.first}T12:00:00`) : null;
    const end = bucket.last ? new Date(`${bucket.last}T12:00:00`) : null;
    const formatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
    return {
      label: start && end ? `${formatter.format(start)} – ${formatter.format(end)}` : '—',
      value: bucket.value,
    };
  });
}

function InitialAvatar({ name }: { name: string }) {
  return <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cardHigh font-title text-sm font-bold text-primary">{name.slice(0, 1).toUpperCase()}</span>;
}

export default async function DashboardPage() {
  const { supabase, role } = await requireRole(['admin', 'finance']);
  const { data, error } = await supabase.rpc('admin_dashboard');
  const dashboard = data as Dashboard | null;
  const ready = !error && dashboard?.ok === true;
  const revenue = sixPeriodBuckets(dashboard?.revenue_30d ?? []);
  const unavailableMessage = error?.code === 'PGRST202'
    ? 'La fonction admin_dashboard est absente du schéma Supabase exposé. Déploie la migration qui crée cette fonction, puis recharge la page.'
    : error?.code === '42703'
      ? 'Le RPC existe, mais une colonne attendue manque dans le schéma. Dans cette version, fee_amount_xaf doit exister dans public.commissions : exécute la migration de réparation mise à jour, puis recharge la page.'
    : dashboard?.ok === false && dashboard.error
      ? `Supabase a refusé la lecture du tableau de bord : ${dashboard.error}`
      : error?.code
        ? `La requête Supabase a échoué (code ${error.code}). Vérifie le déploiement de la fonction et les journaux Supabase.`
        : 'Aucune donnée de tableau de bord n’a été renvoyée par Supabase. Vérifie le rôle admin ou finance du compte et le déploiement de la fonction admin_dashboard.';

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title="Vue d’ensemble"
        subtitle="Activité des créateurs, abonnements et mouvements financiers de la plateforme."
      >
        <Badge tone="primary">Mis à jour à l’ouverture</Badge>
      </PageHeader>

      {!ready ? (
        <Card className="border-pending/20 bg-pendingContainer/50">
          <h2 className="font-title text-base font-bold text-ink">Les indicateurs sont momentanément indisponibles</h2>
          <p className="mt-1 text-sm leading-6 text-muted">{unavailableMessage}</p>
        </Card>
      ) : (
        <>
          <section aria-label="Indicateurs principaux" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="min-h-[148px] overflow-hidden bg-primary p-5 text-white shadow-halo">
              <p className="text-sm font-medium text-white/75">Volume des paiements</p>
              <p className="figure mt-4 font-title text-2xl font-extrabold tracking-tight sm:text-[28px]">{formatXaf(dashboard.gross_xaf)}</p>
              <p className="mt-2 text-xs text-white/70">Total des paiements confirmés</p>
            </Card>
            <MetricCard label="Commissions plateforme" value={formatXaf(dashboard.commission_xaf)} />
            <MetricCard label="Abonnements actifs" value={countLabel(dashboard.active_subscriptions)} tone="success" />
            <Card className="min-h-[148px] p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-muted">Retraits à traiter</p>
                <Badge tone={dashboard.pending_withdrawals > 0 ? 'pending' : 'success'}>{countLabel(dashboard.pending_withdrawals)}</Badge>
              </div>
              <p className="figure mt-4 font-title text-2xl font-bold tracking-tight text-ink">{formatXaf(dashboard.pending_withdrawals_xaf)}</p>
              <Link href="/payouts" className="mt-2 inline-flex text-xs font-semibold text-primary hover:underline">Voir les retraits <span aria-hidden="true">→</span></Link>
            </Card>
          </section>

          <section aria-label="Indicateurs de la plateforme" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Comptes utilisateurs" value={countLabel(dashboard.users)} />
            <MetricCard label="Créateurs approuvés" value={countLabel(dashboard.creators_approved)} tone="success" />
            <MetricCard label="Demandes créateur" value={countLabel(dashboard.creators_pending)} />
            <MetricCard label="Signalements ouverts" value={countLabel(dashboard.open_reports)} tone={dashboard.open_reports > 0 ? 'failure' : undefined} />
          </section>

          <section className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
            <Card className="min-w-0 p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-title text-lg font-bold text-ink">Paiements confirmés</h2>
                  <p className="mt-1 text-sm text-muted">Répartition des 30 derniers jours, regroupée par période de cinq jours.</p>
                </div>
                <Badge tone="neutral">30 derniers jours</Badge>
              </div>
              <BarChart data={revenue} label="Montant des paiements confirmés par période" />
            </Card>

            <Card className="min-w-0 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-title text-lg font-bold text-ink">Créateurs principaux</h2>
                  <p className="mt-1 text-sm text-muted">Classement par revenus bruts enregistrés.</p>
                </div>
                {role === 'admin' ? <Link href="/creators" className="shrink-0 text-xs font-semibold text-primary hover:underline">Liste complète</Link> : null}
              </div>
              {dashboard.top_creators.length ? (
                <ol className="mt-5 space-y-4">
                  {dashboard.top_creators.map((creator, index) => {
                    const name = creator.username?.trim() || 'Créateur';
                    const max = Math.max(...dashboard.top_creators.map((item) => Number(item.gross_xaf) || 0), 1);
                    const share = Math.max(((Number(creator.gross_xaf) || 0) / max) * 100, 4);
                    return (
                      <li key={`${name}-${index}`}>
                        <div className="flex items-center gap-3">
                          <InitialAvatar name={name} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                              <span className="truncate text-sm font-semibold text-ink">{name}</span>
                              <span className="figure text-xs font-semibold text-muted">{formatXaf(creator.gross_xaf)}</span>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-well" aria-hidden="true">
                              <span className="block h-full rounded-pill bg-success" style={{ width: `${share}%` }} />
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="mt-6 rounded-xl bg-well px-4 py-6 text-center text-sm text-muted">Aucun revenu créateur enregistré pour le moment.</p>
              )}
              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-4">
                <div><p className="text-xs text-muted">Frais de paiement</p><p className="figure mt-1 text-sm font-semibold text-ink">{formatXaf(dashboard.fees_xaf)}</p></div>
                <div><p className="text-xs text-muted">Créateurs actifs</p><p className="figure mt-1 text-sm font-semibold text-ink">{countLabel(dashboard.creators_approved)}</p></div>
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
