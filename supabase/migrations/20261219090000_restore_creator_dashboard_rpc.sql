-- Restaure le RPC appelé par l'application mobile dans l'onglet Studio.
-- Cette migration est isolée des migrations historiques afin de réparer une
-- base déjà initialisée où le schéma initial existe sans ce RPC.

begin;

alter table public.commissions
  add column if not exists fee_amount_xaf bigint not null default 0
  check (fee_amount_xaf >= 0);

create or replace function public.creator_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_creator_id uuid;
  v_wallet public.creator_wallets%rowtype;
  v_totals jsonb;
  v_series jsonb;
  v_subs bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Non authentifié.');
  end if;

  select id into v_creator_id
  from public.creators
  where user_id = v_uid and status = 'approved';

  if v_creator_id is null then
    return jsonb_build_object('ok', false, 'error', 'Compte créateur non approuvé.');
  end if;

  select * into v_wallet
  from public.creator_wallets
  where creator_id = v_creator_id;

  select jsonb_build_object(
    'gross_xaf', coalesce(sum(gross_amount_xaf), 0),
    'commission_xaf', coalesce(sum(commission_amount_xaf), 0),
    'fees_xaf', coalesce(sum(fee_amount_xaf), 0),
    'net_xaf', coalesce(sum(creator_amount_xaf), 0)
  ) into v_totals
  from public.commissions
  where creator_id = v_creator_id;

  select coalesce(
    jsonb_agg(jsonb_build_object('day', d::date, 'net_xaf', coalesce(s.net, 0)) order by d),
    '[]'::jsonb
  ) into v_series
  from generate_series(
    (current_date - 29)::timestamp,
    current_date::timestamp,
    interval '1 day'
  ) d
  left join (
    select created_at::date as day, sum(creator_amount_xaf) as net
    from public.commissions
    where creator_id = v_creator_id and created_at >= current_date - 29
    group by 1
  ) s on s.day = d::date;

  select count(*) into v_subs
  from public.subscriptions s
  join public.offers o on o.id = s.offer_id
  where o.creator_id = v_creator_id and s.status = 'active';

  return jsonb_build_object(
    'ok', true,
    'wallet', jsonb_build_object(
      'available_xaf', coalesce(v_wallet.available_balance, 0),
      'pending_xaf', coalesce(v_wallet.pending_balance, 0)
    ),
    'totals', v_totals,
    'withdrawn_xaf', coalesce((
      select sum(amount_xaf)
      from public.withdrawals
      where creator_id = v_creator_id and status = 'paid'
    ), 0),
    'active_subscribers', v_subs,
    'series_30d', v_series
  );
end;
$$;

revoke all on function public.creator_dashboard() from public, anon, authenticated;
grant execute on function public.creator_dashboard() to authenticated;

-- Le RPC peut être immédiatement trouvé par PostgREST sans attendre le prochain refresh.
notify pgrst, 'reload schema';

commit;
