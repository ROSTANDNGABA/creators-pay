-- =========================================================
-- CREATORS PAY
-- Migration 3 : Durcissement sécurité (comptes, retraits, contenus,
--               paramètres plateforme, expiration, Storage)
-- =========================================================

-- 1. Nettoyage des URLs/IDs sensibles sur contents (déjà isolés dans content_sources)
update public.contents
set
  youtube_url = null,
  youtube_video_id = case when access_type = 'free' then youtube_video_id else null end
where youtube_url is not null
   or (access_type = 'paid' and youtube_video_id is not null);

-- 2. Paramètres plateforme (ex: taux de commission configurable)
create table if not exists public.platform_settings (
  key varchar(100) primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

alter table public.platform_settings enable row level security;

create policy "platform_settings_finance_read"
on public.platform_settings for select
using (public.is_finance_or_admin());

create policy "platform_settings_admin_manage"
on public.platform_settings for all
using (public.is_admin())
with check (public.is_admin());

insert into public.platform_settings (key, value)
values ('commission_rate', '{"rate": 15.0}'::jsonb)
on conflict (key) do nothing;

-- 3. Mise à jour sécurisée du profil créateur (sans pouvoir modifier le statut)
create or replace function public.update_my_creator_profile(
  p_description text,
  p_banner_url text default null
)
returns public.creators
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_creator public.creators%rowtype;
begin
  if v_uid is null then
    raise exception 'Non authentifié.';
  end if;

  update public.creators
  set
    description = nullif(trim(coalesce(p_description, '')), ''),
    banner_url = coalesce(nullif(trim(coalesce(p_banner_url, '')), ''), banner_url),
    updated_at = now()
  where user_id = v_uid
  returning * into v_creator;

  if not found then
    raise exception 'Profil créateur introuvable.';
  end if;

  return v_creator;
end;
$$;

grant execute on function public.update_my_creator_profile(text, text) to authenticated;

-- 4. RPC Admin : examiner une demande créateur (atomique + audit)
create or replace function public.review_creator_request(
  p_request_id uuid,
  p_decision public.creator_status,
  p_rejection_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid := auth.uid();
  v_req public.creator_requests%rowtype;
  v_creator public.creators%rowtype;
  v_now timestamptz := now();
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé aux administrateurs.');
  end if;

  if p_decision not in ('approved', 'rejected', 'suspended') then
    return jsonb_build_object('ok', false, 'error', 'Décision invalide.');
  end if;

  select * into v_req
  from public.creator_requests
  where id = p_request_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Demande introuvable.');
  end if;

  update public.creator_requests
  set
    status = p_decision,
    reviewed_by = v_admin_id,
    reviewed_at = v_now,
    rejection_reason = case when p_decision = 'rejected' then p_rejection_reason else null end
  where id = v_req.id;

  update public.creators
  set
    status = p_decision,
    validated_at = case when p_decision = 'approved' then v_now else validated_at end,
    validated_by = case when p_decision = 'approved' then v_admin_id else validated_by end,
    updated_at = v_now
  where user_id = v_req.user_id
  returning * into v_creator;

  if p_decision = 'approved' and v_creator.id is not null then
    insert into public.creator_wallets (creator_id, available_balance, pending_balance)
    values (v_creator.id, 0, 0)
    on conflict (creator_id) do nothing;
  end if;

  insert into public.notifications (user_id, title, message, type, data)
  values (
    v_req.user_id,
    case when p_decision = 'approved' then 'Compte créateur approuvé' else 'Mise à jour de votre demande créateur' end,
    case
      when p_decision = 'approved' then 'Félicitations ! Vous pouvez maintenant publier des contenus et créer des offres.'
      when p_decision = 'rejected' then 'Votre demande a été refusée' || coalesce(' : ' || p_rejection_reason, '.')
      else 'Votre compte créateur a été suspendu.'
    end,
    'creator_review',
    jsonb_build_object('request_id', v_req.id, 'decision', p_decision::text)
  );

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_admin_id,
    'review_creator_request',
    'creator_request',
    v_req.id,
    jsonb_build_object('decision', p_decision::text, 'creator_id', v_creator.id, 'reason', p_rejection_reason)
  );

  return jsonb_build_object('ok', true, 'creator_id', v_creator.id, 'status', p_decision::text);
end;
$$;

grant execute on function public.review_creator_request(uuid, public.creator_status, text) to authenticated;

-- 5. RPC Admin/Finance : traiter un retrait (approve / pay / reject avec remboursement)
create or replace function public.process_withdrawal(
  p_withdrawal_id uuid,
  p_action text,
  p_rejection_reason text default null,
  p_provider_reference text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := auth.uid();
  v_wd public.withdrawals%rowtype;
  v_wallet public.creator_wallets%rowtype;
  v_creator_user_id uuid;
  v_now timestamptz := now();
begin
  if not public.is_finance_or_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé aux équipes finance ou admin.');
  end if;

  if p_action not in ('approve', 'pay', 'reject') then
    return jsonb_build_object('ok', false, 'error', 'Action invalide (approve, pay ou reject).');
  end if;

  select * into v_wd
  from public.withdrawals
  where id = p_withdrawal_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Demande de retrait introuvable.');
  end if;

  if v_wd.status in ('paid', 'rejected') then
    return jsonb_build_object('ok', false, 'error', 'Ce retrait a déjà été finalisé.');
  end if;

  select * into v_wallet
  from public.creator_wallets
  where creator_id = v_wd.creator_id
  for update;

  select user_id into v_creator_user_id from public.creators where id = v_wd.creator_id;

  if p_action = 'approve' then
    update public.withdrawals
    set status = 'approved', reviewed_by = v_actor_id, reviewed_at = v_now, updated_at = v_now
    where id = v_wd.id;

  elsif p_action = 'pay' then
    if v_wallet.pending_balance < v_wd.amount_xaf then
      return jsonb_build_object('ok', false, 'error', 'Solde en attente incohérent.');
    end if;

    update public.creator_wallets
    set pending_balance = pending_balance - v_wd.amount_xaf, updated_at = v_now
    where id = v_wallet.id;

    update public.withdrawals
    set
      status = 'paid',
      reviewed_by = v_actor_id,
      reviewed_at = v_now,
      provider_reference = coalesce(p_provider_reference, provider_reference),
      updated_at = v_now
    where id = v_wd.id;

    insert into public.transactions (creator_id, transaction_type, amount_xaf, description)
    values (v_wd.creator_id, 'payout_paid', -v_wd.amount_xaf, 'Retrait versé (' || v_wd.payment_method || ')');

    if v_creator_user_id is not null then
      insert into public.notifications (user_id, title, message, type, data)
      values (
        v_creator_user_id,
        'Retrait versé',
        'Votre retrait de ' || v_wd.amount_xaf || ' XAF a été envoyé.',
        'withdrawal_paid',
        jsonb_build_object('withdrawal_id', v_wd.id)
      );
    end if;

  elsif p_action = 'reject' then
    if v_wallet.pending_balance < v_wd.amount_xaf then
      return jsonb_build_object('ok', false, 'error', 'Solde en attente incohérent.');
    end if;

    -- Recréditer le solde disponible du créateur
    update public.creator_wallets
    set
      pending_balance = pending_balance - v_wd.amount_xaf,
      available_balance = available_balance + v_wd.amount_xaf,
      updated_at = v_now
    where id = v_wallet.id;

    update public.withdrawals
    set
      status = 'rejected',
      reviewed_by = v_actor_id,
      reviewed_at = v_now,
      rejection_reason = p_rejection_reason,
      updated_at = v_now
    where id = v_wd.id;

    insert into public.transactions (creator_id, transaction_type, amount_xaf, description)
    values (v_wd.creator_id, 'payout_refund', v_wd.amount_xaf, 'Retrait rejeté — fonds recrédités');

    if v_creator_user_id is not null then
      insert into public.notifications (user_id, title, message, type, data)
      values (
        v_creator_user_id,
        'Retrait refusé',
        'Votre demande de retrait de ' || v_wd.amount_xaf || ' XAF a été refusée et recréditée.',
        'withdrawal_rejected',
        jsonb_build_object('withdrawal_id', v_wd.id, 'reason', p_rejection_reason)
      );
    end if;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_actor_id,
    'process_withdrawal_' || p_action,
    'withdrawal',
    v_wd.id,
    jsonb_build_object('amount_xaf', v_wd.amount_xaf, 'reason', p_rejection_reason)
  );

  return jsonb_build_object('ok', true, 'withdrawal_id', v_wd.id, 'action', p_action);
end;
$$;

grant execute on function public.process_withdrawal(uuid, text, text, text) to authenticated;

-- 6. Expiration des abonnements échus (appelable par cron / Edge Function)
create or replace function public.expire_overdue_subscriptions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.subscriptions
  set status = 'expired', updated_at = now()
  where status = 'active'
    and expires_at is not null
    and expires_at <= now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- 7. Buckets Supabase Storage & politiques d'accès sécurisées
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('banners', 'banners', true),
  ('thumbnails', 'thumbnails', true)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public;

create policy "storage_public_read_media"
on storage.objects for select
using (bucket_id in ('avatars', 'banners', 'thumbnails'));

create policy "storage_owner_insert_media"
on storage.objects for insert
to authenticated
with check (
  bucket_id in ('avatars', 'banners', 'thumbnails')
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "storage_owner_update_media"
on storage.objects for update
to authenticated
using (
  bucket_id in ('avatars', 'banners', 'thumbnails')
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "storage_owner_delete_media"
on storage.objects for delete
to authenticated
using (
  bucket_id in ('avatars', 'banners', 'thumbnails')
  and (storage.foldername(name))[1] = auth.uid()::text
);
