-- Restaure le RPC utilisé par le tableau de bord Web.
-- Cette migration est volontairement isolée : elle n'essaie pas de recréer le schéma initial.

begin;

-- Cette colonne est normalement ajoutée par la migration phase 1. Le déploiement
-- initial ayant été interrompu, on la restaure ici de façon idempotente.
alter table public.commissions
  add column if not exists fee_amount_xaf bigint not null default 0
  check (fee_amount_xaf >= 0);

create or replace function public.admin_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_finance_or_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'users', (select count(*) from public.profiles),
    'creators_approved', (select count(*) from public.creators where status = 'approved'),
    'creators_pending', (select count(*) from public.creators where status = 'pending'),
    'active_subscriptions', (select count(*) from public.subscriptions where status = 'active'),
    'gross_xaf', coalesce((select sum(amount_xaf) from public.payments where status = 'succeeded'), 0),
    'commission_xaf', coalesce((select sum(commission_amount_xaf) from public.commissions), 0),
    'fees_xaf', coalesce((select sum(fee_amount_xaf) from public.commissions), 0),
    'pending_withdrawals', (select count(*) from public.withdrawals where status in ('pending', 'approved', 'processing')),
    'pending_withdrawals_xaf', coalesce((select sum(amount_xaf) from public.withdrawals where status in ('pending', 'approved', 'processing')), 0),
    'open_reports', (select count(*) from public.reports where status = 'pending'),
    'revenue_30d', (
      select coalesce(
        jsonb_agg(jsonb_build_object('day', d::date, 'gross_xaf', coalesce(s.g, 0)) order by d),
        '[]'::jsonb
      )
      from generate_series((current_date - 29)::timestamp, current_date::timestamp, interval '1 day') d
      left join (
        select paid_at::date as day, sum(amount_xaf) as g
        from public.payments
        where status = 'succeeded' and paid_at >= current_date - 29
        group by 1
      ) s on s.day = d::date
    ),
    'top_creators', (
      select coalesce(jsonb_agg(t), '[]'::jsonb)
      from (
        select cr.username, sum(cm.gross_amount_xaf) as gross_xaf
        from public.commissions cm
        join public.creators cr on cr.id = cm.creator_id
        group by cr.username
        order by 2 desc
        limit 5
      ) t
    )
  );
end;
$$;

revoke all on function public.admin_dashboard() from public, anon, authenticated;
grant execute on function public.admin_dashboard() to authenticated;

notify pgrst, 'reload schema';

commit;
