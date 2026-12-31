-- =========================================================
-- CREATORS PAY
-- Migration 4 (Phase 1) : durcissement sécurité et circuit de paiement
--
--  * REVOKE/GRANT stricts : plus aucune fonction ni table exposée par défaut
--  * process_payment_webhook réservé à service_role, taux lu en base, idempotent
--  * création atomique de la souscription et du paiement (create_pending_payment)
--  * validation YouTube et numéros camerounais côté base
--  * expiration des abonnements et des paiements en attente (pg_cron si dispo)
--  * RPC de calcul financier et d'administration (avec journal d'audit)
--
-- Les migrations 1 à 3 ne sont pas modifiées.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Fonctions utilitaires (pures, testables)
-- ---------------------------------------------------------

-- Numéro mobile camerounais : 9 chiffres commençant par 6, préfixe +237 / 237 / 00237 facultatif.
-- Renvoie la forme canonique 2376XXXXXXXX ou NULL. Le préfixe opérateur n'est volontairement
-- pas contrôlé (plages à confirmer auprès de l'ARCEP).
create or replace function public.normalize_cm_phone(p_phone text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := regexp_replace(coalesce(p_phone, ''), '[\s.\-()]', '', 'g');
begin
  v := regexp_replace(v, '^(\+|00)', '');
  if v ~ '^(237)?6[0-9]{8}$' then
    return case when length(v) = 9 then '237' || v else v end;
  end if;
  return null;
end;
$$;

-- Même expression régulière que src/utils/youtube.ts (parité vérifiée par les tests).
create or replace function public.extract_youtube_id(p_url text)
returns text
language sql
immutable
set search_path = ''
as $$
  select substring(
    btrim(coalesce(p_url, ''))
    from '^(?:https?://)?(?:www\.|m\.)?(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|live/)|youtu\.be/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$'
  );
$$;

create or replace function public.setting_number(p_key text, p_default numeric)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select (value ->> 'rate')::numeric from public.platform_settings where key = p_key),
    (select (value ->> 'value')::numeric from public.platform_settings where key = p_key),
    p_default
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------
-- 2. Colonnes et tables complémentaires
-- ---------------------------------------------------------

-- Frais applicables (frais prestataire) : revenu créateur = payé - commission - frais.
alter table public.commissions
  add column if not exists fee_amount_xaf bigint not null default 0 check (fee_amount_xaf >= 0);

-- Données privées de l'utilisateur (le profil est lisible par tous, pas ces champs).
create table if not exists public.private_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  phone varchar(20) check (phone is null or phone ~ '^2376[0-9]{8}$'),
  updated_at timestamptz not null default now()
);
alter table public.private_profiles enable row level security;
-- La migration peut être rejouée sur une base partiellement initialisée.
drop policy if exists "private_profiles_owner_read" on public.private_profiles;
drop policy if exists "private_profiles_owner_insert" on public.private_profiles;
drop policy if exists "private_profiles_owner_update" on public.private_profiles;
create policy "private_profiles_owner_read" on public.private_profiles for select
  using (auth.uid() = user_id or public.is_admin());
create policy "private_profiles_owner_insert" on public.private_profiles for insert
  with check (auth.uid() = user_id);
create policy "private_profiles_owner_update" on public.private_profiles for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Suspension de compte (lecture par le propriétaire pour afficher l'écran bloquant).
create table if not exists public.account_flags (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  suspended_at timestamptz,
  suspended_reason text,
  updated_at timestamptz not null default now()
);
alter table public.account_flags enable row level security;
drop policy if exists "account_flags_owner_read" on public.account_flags;
create policy "account_flags_owner_read" on public.account_flags for select
  using (auth.uid() = user_id or public.is_admin());

-- Le trigger d'inscription enregistre aussi le téléphone (normalisé) dans private_profiles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text := public.normalize_cm_phone(new.raw_user_meta_data ->> 'phone');
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1))
  );
  insert into public.private_profiles (user_id, phone) values (new.id, v_phone);
  return new;
end;
$$;

-- ---------------------------------------------------------
-- 3. Contraintes et index
-- ---------------------------------------------------------

-- Ces contraintes peuvent déjà exister (et avoir été élargies par une migration
-- postérieure, ex. CamPay) : on ne les ajoute que si elles sont absentes.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'payments_provider_check') then
    alter table public.payments
      add constraint payments_provider_check
      check (provider in ('mock', 'mtn_momo', 'orange_money', 'cinetpay', 'notchpay'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'withdrawals_method_check') then
    alter table public.withdrawals
      add constraint withdrawals_method_check
      check (payment_method in ('mtn_momo', 'orange_money'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'offers_active_price_check') then
    alter table public.offers
      add constraint offers_active_price_check
      check (status <> 'active' or price_xaf >= 100);
  end if;
end $$;

-- Une seule souscription en cours ou active par utilisateur et par offre.
create unique index if not exists uq_subscriptions_open
  on public.subscriptions (user_id, offer_id)
  where status in ('pending', 'active');

create index if not exists idx_subscriptions_expiry on public.subscriptions (status, expires_at);
create index if not exists idx_payments_pending on public.payments (created_at) where status = 'pending';
create index if not exists idx_transactions_creator_date on public.transactions (creator_id, created_at desc);
create index if not exists idx_withdrawals_status on public.withdrawals (status, created_at);
create index if not exists idx_notifications_unread on public.notifications (user_id, is_read, created_at desc);
create index if not exists idx_audit_logs_date on public.audit_logs (created_at desc);
create index if not exists idx_reports_status on public.reports (status, created_at desc);
create index if not exists idx_contents_published on public.contents (published_at desc) where status = 'published';
create index if not exists idx_offer_contents_content on public.offer_contents (content_id);

create extension if not exists pg_trgm;
create index if not exists idx_contents_title_trgm on public.contents using gin (title gin_trgm_ops);
create index if not exists idx_contents_fts on public.contents using gin (
  to_tsvector('french'::regconfig, coalesce(title, '') || ' ' || coalesce(description, ''))
);

-- ---------------------------------------------------------
-- 4. Triggers : updated_at, contenus, sources YouTube
-- ---------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['profiles','creators','offers','subscriptions','payments','withdrawals','creator_wallets','private_profiles','account_flags']
  loop
    execute format('drop trigger if exists trg_touch_%1$s on public.%1$s', t);
    execute format('create trigger trg_touch_%1$s before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Garde sur contents : jamais d'URL YouTube en clair ici, pas de changement de propriétaire,
-- un contenu rejeté par la modération ne peut pas être republié par son créateur.
create or replace function public.contents_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.youtube_url := null;
  new.updated_at := now();

  if tg_op = 'UPDATE' then
    if new.creator_id <> old.creator_id then
      raise exception 'Le propriétaire d''un contenu ne peut pas changer.' using errcode = '42501';
    end if;
    if auth.uid() is not null and old.status = 'rejected' and new.status <> 'rejected' and not public.is_admin() then
      raise exception 'Contenu rejeté par la modération : republication impossible.' using errcode = '42501';
    end if;
  end if;

  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := now();
  end if;

  if new.access_type = 'paid' then
    new.youtube_video_id := null;
  else
    new.youtube_video_id := (select cs.youtube_video_id from public.content_sources cs where cs.content_id = new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_contents_guard on public.contents;
create trigger trg_contents_guard before insert or update on public.contents
  for each row execute function public.contents_guard();

-- content_sources : l'identifiant YouTube est TOUJOURS recalculé côté base.
create or replace function public.content_sources_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.youtube_url := btrim(new.youtube_url);
  new.youtube_video_id := public.extract_youtube_id(new.youtube_url);
  if new.youtube_video_id is null then
    raise exception 'URL YouTube invalide.' using errcode = '22023';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_content_sources_guard on public.content_sources;
create trigger trg_content_sources_guard before insert or update on public.content_sources
  for each row execute function public.content_sources_guard();

-- Après écriture d'une source : synchronise l'identifiant public (contenus gratuits uniquement).
create or replace function public.content_sources_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.contents
  set youtube_video_id = case when access_type = 'free' then new.youtube_video_id else null end
  where id = new.content_id;
  return null;
end;
$$;

drop trigger if exists trg_content_sources_sync on public.content_sources;
create trigger trg_content_sources_sync after insert or update on public.content_sources
  for each row execute function public.content_sources_sync();

-- ---------------------------------------------------------
-- 5. Paiement : création atomique, webhook idempotent, expirations
-- ---------------------------------------------------------

-- Remplace la version de la migration 2 (taux de commission passé en paramètre).
drop function if exists public.process_payment_webhook(text, public.payment_status, jsonb, numeric);

create or replace function public.create_pending_payment(
  p_user_id uuid,
  p_offer_id uuid,
  p_provider text,
  p_phone text,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_offer public.offers%rowtype;
  v_creator_status public.creator_status;
  v_phone text := public.normalize_cm_phone(p_phone);
  v_payment public.payments%rowtype;
  v_sub_id uuid;
  v_reference text;
  v_suspended timestamptz;
begin
  if p_user_id is null or p_offer_id is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_request', 'error', 'Requête invalide.');
  end if;
  if p_provider is null or p_provider not in ('mock', 'mtn_momo', 'orange_money', 'cinetpay', 'notchpay') then
    return jsonb_build_object('ok', false, 'code', 'invalid_provider', 'error', 'Moyen de paiement non supporté.');
  end if;
  if v_phone is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_phone', 'error', 'Numéro Mobile Money invalide (9 chiffres commençant par 6).');
  end if;

  -- Rejeu avec la même clé d'idempotence : on renvoie le paiement existant.
  if p_idempotency_key is not null then
    select * into v_payment from public.payments where idempotency_key = p_idempotency_key;
    if found then
      if v_payment.user_id <> p_user_id then
        return jsonb_build_object('ok', false, 'code', 'idempotency_conflict', 'error', 'Clé d''idempotence déjà utilisée.');
      end if;
      return jsonb_build_object('ok', true, 'reused', true, 'payment_id', v_payment.id,
        'subscription_id', v_payment.subscription_id, 'provider_reference', v_payment.provider_reference,
        'amount_xaf', v_payment.amount_xaf, 'status', v_payment.status);
    end if;
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    return jsonb_build_object('ok', false, 'code', 'unknown_user', 'error', 'Utilisateur introuvable.');
  end if;
  select suspended_at into v_suspended from public.account_flags where user_id = p_user_id;
  if v_suspended is not null then
    return jsonb_build_object('ok', false, 'code', 'account_suspended', 'error', 'Compte suspendu.');
  end if;

  select o.* into v_offer from public.offers o where o.id = p_offer_id and o.status = 'active';
  if not found then
    return jsonb_build_object('ok', false, 'code', 'offer_unavailable', 'error', 'Offre introuvable ou inactive.');
  end if;
  select status into v_creator_status from public.creators where id = v_offer.creator_id;
  if v_creator_status is distinct from 'approved' then
    return jsonb_build_object('ok', false, 'code', 'offer_unavailable', 'error', 'Offre introuvable ou inactive.');
  end if;

  if exists (select 1 from public.subscriptions where user_id = p_user_id and offer_id = p_offer_id and status = 'active') then
    return jsonb_build_object('ok', false, 'code', 'already_subscribed', 'error', 'Vous êtes déjà abonné à cette offre.');
  end if;

  -- Anti-doublon : un paiement en attente récent pour la même offre est réutilisé.
  select p.* into v_payment
  from public.payments p
  join public.subscriptions s on s.id = p.subscription_id
  where p.user_id = p_user_id and s.offer_id = p_offer_id
    and p.status = 'pending' and p.created_at > now() - interval '15 minutes'
  order by p.created_at desc limit 1;
  if found then
    return jsonb_build_object('ok', true, 'reused', true, 'payment_id', v_payment.id,
      'subscription_id', v_payment.subscription_id, 'provider_reference', v_payment.provider_reference,
      'amount_xaf', v_payment.amount_xaf, 'status', v_payment.status);
  end if;

  -- Limitation de tentatives : 5 initiations par 10 minutes et par utilisateur.
  if (select count(*) from public.payments where user_id = p_user_id and created_at > now() - interval '10 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'code', 'rate_limited', 'error', 'Trop de tentatives. Réessayez dans quelques minutes.');
  end if;

  v_reference := 'CP-' || to_char(now() at time zone 'utc', 'YYYYMMDDHH24MISS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);

  begin
    insert into public.subscriptions (user_id, offer_id, status)
    values (p_user_id, p_offer_id, 'pending') returning id into v_sub_id;

    insert into public.payments (user_id, subscription_id, provider, provider_reference, idempotency_key,
                                 amount_xaf, status, provider_response)
    values (p_user_id, v_sub_id, p_provider, v_reference, coalesce(p_idempotency_key, v_reference),
            v_offer.price_xaf, 'pending',
            jsonb_build_object('phone_last4', right(v_phone, 4), 'mode', p_provider))
    returning * into v_payment;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'duplicate_in_progress', 'error', 'Un paiement est déjà en cours pour cette offre.');
  end;

  return jsonb_build_object('ok', true, 'reused', false, 'payment_id', v_payment.id, 'subscription_id', v_sub_id,
    'provider_reference', v_payment.provider_reference, 'amount_xaf', v_payment.amount_xaf, 'status', v_payment.status);
end;
$$;

create or replace function public.process_payment_webhook(
  p_provider_reference text,
  p_status public.payment_status,
  p_provider_response jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payments%rowtype;
  v_sub public.subscriptions%rowtype;
  v_offer public.offers%rowtype;
  v_creator_user_id uuid;
  v_rate numeric;
  v_fee_rate numeric;
  v_commission bigint;
  v_fee bigint;
  v_net bigint;
  v_now timestamptz := now();
begin
  if p_status = 'pending' then
    return jsonb_build_object('ok', false, 'error', 'invalid_status');
  end if;

  -- Verrou de ligne : deux webhooks simultanés sont sérialisés.
  select * into v_payment from public.payments where provider_reference = p_provider_reference for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'payment_not_found');
  end if;

  -- Idempotence : un paiement déjà finalisé n'est jamais retraité.
  if v_payment.status <> 'pending' then
    if v_payment.status <> p_status then
      insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
      values (null, 'payment_webhook_ignored', 'payment', v_payment.id,
              jsonb_build_object('current', v_payment.status::text, 'received', p_status::text));
    end if;
    return jsonb_build_object('ok', true, 'already_processed', true, 'status', v_payment.status::text, 'payment_id', v_payment.id);
  end if;

  if p_status = 'succeeded' then
    select * into v_sub from public.subscriptions where id = v_payment.subscription_id for update;
    select * into v_offer from public.offers where id = v_sub.offer_id;

    v_rate := public.setting_number('commission_rate', 15);
    v_fee_rate := public.setting_number('payment_fee_rate', 0);
    v_commission := round(v_payment.amount_xaf * v_rate / 100.0);
    v_fee := round(v_payment.amount_xaf * v_fee_rate / 100.0);
    v_net := greatest(v_payment.amount_xaf - v_commission - v_fee, 0);

    update public.payments
    set status = 'succeeded', paid_at = v_now,
        provider_response = coalesce(provider_response, '{}'::jsonb) || coalesce(p_provider_response, '{}'::jsonb)
    where id = v_payment.id;

    update public.subscriptions
    set status = 'active', starts_at = v_now, expires_at = v_now + make_interval(days => v_offer.duration_days)
    where id = v_sub.id;

    insert into public.commissions (payment_id, creator_id, gross_amount_xaf, commission_rate,
                                    commission_amount_xaf, fee_amount_xaf, creator_amount_xaf)
    values (v_payment.id, v_offer.creator_id, v_payment.amount_xaf, v_rate, v_commission, v_fee, v_net);

    insert into public.transactions (creator_id, payment_id, transaction_type, amount_xaf, description)
    values (v_offer.creator_id, v_payment.id, 'payment', v_payment.amount_xaf, 'Paiement abonnement ' || v_offer.name),
           (v_offer.creator_id, v_payment.id, 'commission', -v_commission, 'Commission plateforme (' || v_rate || '%)');
    if v_fee > 0 then
      insert into public.transactions (creator_id, payment_id, transaction_type, amount_xaf, description)
      values (v_offer.creator_id, v_payment.id, 'fee', -v_fee, 'Frais de paiement (' || v_fee_rate || '%)');
    end if;

    insert into public.creator_wallets (creator_id, available_balance, pending_balance)
    values (v_offer.creator_id, v_net, 0)
    on conflict (creator_id) do update
      set available_balance = public.creator_wallets.available_balance + excluded.available_balance;

    select user_id into v_creator_user_id from public.creators where id = v_offer.creator_id;

    insert into public.notifications (user_id, title, message, type, data)
    values (v_payment.user_id, 'Abonnement activé',
            'Votre paiement de ' || v_payment.amount_xaf || ' XAF a été confirmé.', 'payment_succeeded',
            jsonb_build_object('payment_id', v_payment.id, 'subscription_id', v_sub.id));
    if v_creator_user_id is not null then
      insert into public.notifications (user_id, title, message, type, data)
      values (v_creator_user_id, 'Nouvel abonné',
              'Vous avez reçu ' || v_net || ' XAF net sur votre portefeuille.', 'creator_earning',
              jsonb_build_object('payment_id', v_payment.id, 'amount_xaf', v_net));
    end if;

    return jsonb_build_object('ok', true, 'status', 'succeeded', 'payment_id', v_payment.id,
                              'commission_xaf', v_commission, 'fee_xaf', v_fee, 'creator_net_xaf', v_net);
  end if;

  -- failed ou cancelled
  update public.payments
  set status = p_status,
      provider_response = coalesce(provider_response, '{}'::jsonb) || coalesce(p_provider_response, '{}'::jsonb)
  where id = v_payment.id;

  update public.subscriptions set status = 'cancelled'
  where id = v_payment.subscription_id and status = 'pending';

  insert into public.notifications (user_id, title, message, type, data)
  values (v_payment.user_id,
          case when p_status = 'failed' then 'Paiement échoué' else 'Paiement annulé' end,
          'Votre paiement de ' || v_payment.amount_xaf || ' XAF n''a pas abouti. Aucun montant n''a été débité par Creators Pay.',
          'payment_' || p_status::text,
          jsonb_build_object('payment_id', v_payment.id));

  return jsonb_build_object('ok', true, 'status', p_status::text, 'payment_id', v_payment.id);
end;
$$;

-- Paiements restés en attente : annulés après 30 minutes.
create or replace function public.expire_stale_payments()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_count integer := 0;
begin
  for r in
    select provider_reference from public.payments
    where status = 'pending' and created_at < now() - interval '30 minutes'
    order by created_at limit 500
  loop
    perform public.process_payment_webhook(r.provider_reference, 'cancelled', '{"reason":"timeout"}'::jsonb);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

create or replace function public.expire_overdue_subscriptions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  with e as (
    update public.subscriptions
    set status = 'expired'
    where status = 'active' and expires_at is not null and expires_at <= now()
    returning id, user_id
  ), n as (
    insert into public.notifications (user_id, title, message, type, data)
    select user_id, 'Abonnement expiré', 'Votre abonnement est arrivé à échéance. Renouvelez-le pour garder l''accès.',
           'subscription_expired', jsonb_build_object('subscription_id', id)
    from e
    returning 1
  )
  select count(*) into v_count from e;
  return v_count;
end;
$$;

-- Planification toutes les 15 minutes si pg_cron est disponible (sinon : Edge Function expire-subscriptions).
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron indisponible : planifier l''Edge Function expire-subscriptions à la place (%).', sqlerrm;
  end;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('creators-pay-expirations', '*/15 * * * *',
      'select public.expire_overdue_subscriptions(); select public.expire_stale_payments();');
  end if;
end $$;

-- ---------------------------------------------------------
-- 6. Retraits (validation, machine à états, verrous)
-- ---------------------------------------------------------

insert into public.platform_settings (key, value) values
  ('min_withdrawal_xaf', '{"value": 1000}'::jsonb),
  ('payment_fee_rate', '{"rate": 0}'::jsonb)
on conflict (key) do nothing;

create or replace function public.request_creator_withdrawal(
  p_amount_xaf bigint,
  p_payment_method varchar(50),
  p_account_reference text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_creator public.creators%rowtype;
  v_wallet public.creator_wallets%rowtype;
  v_phone text := public.normalize_cm_phone(p_account_reference);
  v_min bigint := public.setting_number('min_withdrawal_xaf', 1000)::bigint;
  v_withdrawal_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'unauthorized', 'error', 'Non authentifié.');
  end if;
  if p_payment_method is null or p_payment_method not in ('mtn_momo', 'orange_money') then
    return jsonb_build_object('ok', false, 'code', 'invalid_method', 'error', 'Moyen de retrait non supporté.');
  end if;
  if v_phone is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_phone', 'error', 'Numéro Mobile Money invalide.');
  end if;
  if p_amount_xaf is null or p_amount_xaf < v_min then
    return jsonb_build_object('ok', false, 'code', 'below_minimum',
      'error', 'Le montant minimum de retrait est de ' || v_min || ' XAF.');
  end if;

  select * into v_creator from public.creators where user_id = v_uid and status = 'approved';
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_creator', 'error', 'Compte créateur non approuvé.');
  end if;

  select * into v_wallet from public.creator_wallets where creator_id = v_creator.id for update;
  if not found or v_wallet.available_balance < p_amount_xaf then
    return jsonb_build_object('ok', false, 'code', 'insufficient_funds', 'error', 'Solde disponible insuffisant.');
  end if;

  if (select count(*) from public.withdrawals where creator_id = v_creator.id and status in ('pending', 'approved', 'processing')) >= 3 then
    return jsonb_build_object('ok', false, 'code', 'too_many_pending', 'error', 'Trois demandes sont déjà en cours de traitement.');
  end if;

  update public.creator_wallets
  set available_balance = available_balance - p_amount_xaf, pending_balance = pending_balance + p_amount_xaf
  where id = v_wallet.id;

  insert into public.withdrawals (creator_id, amount_xaf, payment_method, account_reference, status)
  values (v_creator.id, p_amount_xaf, p_payment_method, v_phone, 'pending')
  returning id into v_withdrawal_id;

  insert into public.transactions (creator_id, transaction_type, amount_xaf, description)
  values (v_creator.id, 'payout_request', -p_amount_xaf, 'Demande de retrait (' || p_payment_method || ')');

  return jsonb_build_object('ok', true, 'withdrawal_id', v_withdrawal_id);
end;
$$;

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

  select * into v_wd from public.withdrawals where id = p_withdrawal_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Demande de retrait introuvable.');
  end if;
  if v_wd.status in ('paid', 'rejected') then
    return jsonb_build_object('ok', false, 'error', 'Ce retrait a déjà été finalisé.');
  end if;
  if p_action = 'approve' and v_wd.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error', 'Seule une demande en attente peut être approuvée.');
  end if;
  if p_action = 'pay' and v_wd.status not in ('approved', 'processing') then
    return jsonb_build_object('ok', false, 'error', 'Le retrait doit être approuvé avant d''être payé.');
  end if;

  select * into v_wallet from public.creator_wallets where creator_id = v_wd.creator_id for update;
  if not found or v_wallet.pending_balance < v_wd.amount_xaf then
    return jsonb_build_object('ok', false, 'error', 'Solde en attente incohérent.');
  end if;

  select user_id into v_creator_user_id from public.creators where id = v_wd.creator_id;

  if p_action = 'approve' then
    update public.withdrawals set status = 'approved', reviewed_by = v_actor_id, reviewed_at = v_now where id = v_wd.id;
    insert into public.notifications (user_id, title, message, type, data)
    values (v_creator_user_id, 'Retrait approuvé', 'Votre retrait de ' || v_wd.amount_xaf || ' XAF est approuvé, le versement suit.',
            'withdrawal_approved', jsonb_build_object('withdrawal_id', v_wd.id));

  elsif p_action = 'pay' then
    update public.creator_wallets set pending_balance = pending_balance - v_wd.amount_xaf where id = v_wallet.id;
    update public.withdrawals
    set status = 'paid', reviewed_by = v_actor_id, reviewed_at = v_now,
        provider_reference = coalesce(p_provider_reference, provider_reference)
    where id = v_wd.id;
    insert into public.transactions (creator_id, transaction_type, amount_xaf, description)
    values (v_wd.creator_id, 'payout_paid', -v_wd.amount_xaf, 'Retrait versé (' || v_wd.payment_method || ')');
    insert into public.notifications (user_id, title, message, type, data)
    values (v_creator_user_id, 'Retrait versé', 'Votre retrait de ' || v_wd.amount_xaf || ' XAF a été envoyé.',
            'withdrawal_paid', jsonb_build_object('withdrawal_id', v_wd.id));

  else -- reject
    update public.creator_wallets
    set pending_balance = pending_balance - v_wd.amount_xaf, available_balance = available_balance + v_wd.amount_xaf
    where id = v_wallet.id;
    update public.withdrawals
    set status = 'rejected', reviewed_by = v_actor_id, reviewed_at = v_now, rejection_reason = p_rejection_reason
    where id = v_wd.id;
    insert into public.transactions (creator_id, transaction_type, amount_xaf, description)
    values (v_wd.creator_id, 'payout_refund', v_wd.amount_xaf, 'Retrait rejeté, fonds recrédités');
    insert into public.notifications (user_id, title, message, type, data)
    values (v_creator_user_id, 'Retrait refusé',
            'Votre demande de retrait de ' || v_wd.amount_xaf || ' XAF a été refusée et recréditée.',
            'withdrawal_rejected', jsonb_build_object('withdrawal_id', v_wd.id, 'reason', p_rejection_reason));
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (v_actor_id, 'process_withdrawal_' || p_action, 'withdrawal', v_wd.id,
          jsonb_build_object('amount_xaf', v_wd.amount_xaf, 'reason', p_rejection_reason));

  return jsonb_build_object('ok', true, 'withdrawal_id', v_wd.id, 'action', p_action);
end;
$$;

-- ---------------------------------------------------------
-- 7. Lecture : recherche, tableau de bord créateur (calculs en SQL)
-- ---------------------------------------------------------

create or replace function public.search_contents(
  p_query text default null,
  p_category_id uuid default null,
  p_access public.content_access default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid, title varchar, description text, thumbnail_url text, access_type public.content_access,
  category_id uuid, creator_id uuid, creator_username varchar, creator_display_name varchar,
  creator_avatar_url text, published_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  select c.id, c.title, c.description, c.thumbnail_url, c.access_type, c.category_id, c.creator_id,
         cr.username, p.display_name, p.avatar_url, c.published_at
  from public.contents c
  join public.creators cr on cr.id = c.creator_id
  join public.profiles p on p.id = cr.user_id
  where c.status = 'published' and cr.status = 'approved'
    and (p_category_id is null or c.category_id = p_category_id)
    and (p_access is null or c.access_type = p_access)
    and (
      nullif(btrim(coalesce(p_query, '')), '') is null
      or to_tsvector('french'::regconfig, coalesce(c.title, '') || ' ' || coalesce(c.description, ''))
           @@ websearch_to_tsquery('french'::regconfig, p_query)
      or c.title ilike '%' || replace(replace(replace(btrim(p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      or cr.username ilike '%' || replace(replace(replace(btrim(p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%'
    )
  order by c.published_at desc nulls last, c.created_at desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
$$;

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
  select id into v_creator_id from public.creators where user_id = v_uid and status = 'approved';
  if v_creator_id is null then
    return jsonb_build_object('ok', false, 'error', 'Compte créateur non approuvé.');
  end if;
  select * into v_wallet from public.creator_wallets where creator_id = v_creator_id;

  select jsonb_build_object(
    'gross_xaf', coalesce(sum(gross_amount_xaf), 0),
    'commission_xaf', coalesce(sum(commission_amount_xaf), 0),
    'fees_xaf', coalesce(sum(fee_amount_xaf), 0),
    'net_xaf', coalesce(sum(creator_amount_xaf), 0)
  ) into v_totals
  from public.commissions where creator_id = v_creator_id;

  select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'net_xaf', coalesce(s.net, 0)) order by d), '[]'::jsonb)
  into v_series
  from generate_series((current_date - 29)::timestamp, current_date::timestamp, interval '1 day') d
  left join (
    select created_at::date as day, sum(creator_amount_xaf) as net
    from public.commissions
    where creator_id = v_creator_id and created_at >= current_date - 29
    group by 1
  ) s on s.day = d::date;

  select count(*) into v_subs
  from public.subscriptions s join public.offers o on o.id = s.offer_id
  where o.creator_id = v_creator_id and s.status = 'active';

  return jsonb_build_object(
    'ok', true,
    'wallet', jsonb_build_object('available_xaf', coalesce(v_wallet.available_balance, 0), 'pending_xaf', coalesce(v_wallet.pending_balance, 0)),
    'totals', v_totals,
    'withdrawn_xaf', coalesce((select sum(amount_xaf) from public.withdrawals where creator_id = v_creator_id and status = 'paid'), 0),
    'active_subscribers', v_subs,
    'series_30d', v_series
  );
end;
$$;

-- ---------------------------------------------------------
-- 8. Administration (toutes les actions sont journalisées)
-- ---------------------------------------------------------

create or replace function public.admin_set_creator_status(p_creator_id uuid, p_status public.creator_status, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator public.creators%rowtype;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé aux administrateurs.');
  end if;
  if p_status not in ('approved', 'suspended', 'rejected') then
    return jsonb_build_object('ok', false, 'error', 'Statut invalide.');
  end if;
  update public.creators
  set status = p_status,
      validated_at = case when p_status = 'approved' then now() else validated_at end,
      validated_by = case when p_status = 'approved' then auth.uid() else validated_by end
  where id = p_creator_id returning * into v_creator;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Créateur introuvable.');
  end if;
  if p_status = 'approved' then
    insert into public.creator_wallets (creator_id) values (v_creator.id) on conflict (creator_id) do nothing;
  end if;
  insert into public.notifications (user_id, title, message, type, data)
  values (v_creator.user_id, 'Statut créateur mis à jour',
          case p_status when 'approved' then 'Votre compte créateur est actif.'
                        when 'suspended' then 'Votre compte créateur a été suspendu' || coalesce(' : ' || p_reason, '.')
                        else 'Votre statut créateur a été refusé' || coalesce(' : ' || p_reason, '.') end,
          'creator_status', jsonb_build_object('status', p_status::text));
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'set_creator_status', 'creator', v_creator.id, jsonb_build_object('status', p_status::text, 'reason', p_reason));
  return jsonb_build_object('ok', true, 'creator_id', v_creator.id, 'status', p_status::text);
end;
$$;

create or replace function public.admin_moderate_content(p_content_id uuid, p_status public.content_status, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_content public.contents%rowtype;
  v_owner uuid;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé aux administrateurs.');
  end if;
  if p_status not in ('published', 'rejected', 'archived', 'pending_review') then
    return jsonb_build_object('ok', false, 'error', 'Statut invalide.');
  end if;
  update public.contents set status = p_status where id = p_content_id returning * into v_content;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Contenu introuvable.');
  end if;
  select user_id into v_owner from public.creators where id = v_content.creator_id;
  insert into public.notifications (user_id, title, message, type, data)
  values (v_owner, 'Modération de contenu',
          '« ' || v_content.title || ' » : ' || p_status::text || coalesce(' (' || p_reason || ')', ''),
          'content_moderation', jsonb_build_object('content_id', v_content.id, 'status', p_status::text));
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'moderate_content', 'content', v_content.id, jsonb_build_object('status', p_status::text, 'reason', p_reason));
  return jsonb_build_object('ok', true, 'content_id', v_content.id, 'status', p_status::text);
end;
$$;

create or replace function public.admin_review_report(p_report_id uuid, p_status text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé aux administrateurs.');
  end if;
  if p_status not in ('reviewed', 'dismissed', 'actioned') then
    return jsonb_build_object('ok', false, 'error', 'Statut invalide.');
  end if;
  update public.reports set status = p_status, reviewed_by = auth.uid(), reviewed_at = now() where id = p_report_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Signalement introuvable.');
  end if;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'review_report', 'report', p_report_id, jsonb_build_object('status', p_status, 'note', p_note));
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_set_account_suspension(p_user_id uuid, p_suspended boolean, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé aux administrateurs.');
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    return jsonb_build_object('ok', false, 'error', 'Utilisateur introuvable.');
  end if;
  insert into public.account_flags (user_id, suspended_at, suspended_reason)
  values (p_user_id, case when p_suspended then now() end, case when p_suspended then p_reason end)
  on conflict (user_id) do update
    set suspended_at = excluded.suspended_at, suspended_reason = excluded.suspended_reason;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), case when p_suspended then 'suspend_account' else 'restore_account' end, 'profile', p_user_id,
          jsonb_build_object('reason', p_reason));
  return jsonb_build_object('ok', true, 'suspended', p_suspended);
end;
$$;

create or replace function public.admin_save_category(
  p_id uuid, p_name text, p_slug text, p_description text default null, p_is_active boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé aux administrateurs.');
  end if;
  if nullif(btrim(coalesce(p_name, '')), '') is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    return jsonb_build_object('ok', false, 'error', 'Nom ou slug invalide.');
  end if;
  if p_id is null then
    insert into public.categories (name, slug, description, is_active) values (btrim(p_name), p_slug, p_description, p_is_active)
    returning id into v_id;
  else
    update public.categories set name = btrim(p_name), slug = p_slug, description = p_description, is_active = p_is_active
    where id = p_id returning id into v_id;
  end if;
  if v_id is null then
    return jsonb_build_object('ok', false, 'error', 'Catégorie introuvable.');
  end if;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'save_category', 'category', v_id, jsonb_build_object('slug', p_slug, 'is_active', p_is_active));
  return jsonb_build_object('ok', true, 'category_id', v_id);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'error', 'Ce slug existe déjà.');
end;
$$;

create or replace function public.admin_set_setting(p_key text, p_value numeric)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_json jsonb;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Accès réservé aux administrateurs.');
  end if;
  if p_key = 'commission_rate' and p_value between 0 and 50 then
    v_json := jsonb_build_object('rate', p_value);
  elsif p_key = 'payment_fee_rate' and p_value between 0 and 20 then
    v_json := jsonb_build_object('rate', p_value);
  elsif p_key = 'min_withdrawal_xaf' and p_value >= 100 and p_value = trunc(p_value) then
    v_json := jsonb_build_object('value', p_value);
  else
    return jsonb_build_object('ok', false, 'error', 'Paramètre ou valeur invalide.');
  end if;
  insert into public.platform_settings (key, value, updated_by) values (p_key, v_json, auth.uid())
  on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now();
  insert into public.audit_logs (actor_id, action, entity_type, details)
  values (auth.uid(), 'set_setting', 'platform_settings', jsonb_build_object('key', p_key, 'value', p_value));
  return jsonb_build_object('ok', true);
end;
$$;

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
      select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'gross_xaf', coalesce(s.g, 0)) order by d), '[]'::jsonb)
      from generate_series((current_date - 29)::timestamp, current_date::timestamp, interval '1 day') d
      left join (select paid_at::date as day, sum(amount_xaf) g from public.payments
                 where status = 'succeeded' and paid_at >= current_date - 29 group by 1) s on s.day = d::date
    ),
    'top_creators', (
      select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select cr.username, sum(cm.gross_amount_xaf) as gross_xaf
        from public.commissions cm join public.creators cr on cr.id = cm.creator_id
        group by cr.username order by 2 desc limit 5) t
    )
  );
end;
$$;

-- ---------------------------------------------------------
-- 9. Privilèges : tout est refusé par défaut, puis on accorde le strict nécessaire
-- ---------------------------------------------------------

revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- Lecture publique (le contenu exposé est filtré par RLS).
grant select on public.profiles, public.creators, public.categories, public.contents,
                public.offers, public.offer_contents to anon, authenticated;

grant select on public.creator_requests, public.content_sources, public.subscriptions, public.payments,
                public.creator_wallets, public.transactions, public.commissions, public.withdrawals,
                public.notifications, public.reports, public.audit_logs, public.platform_settings,
                public.private_profiles, public.account_flags to authenticated;

grant insert (user_id, username, description, banner_url) on public.creators to authenticated;
grant insert (user_id, motivation, portfolio_url) on public.creator_requests to authenticated;
grant insert (creator_id, category_id, title, description, thumbnail_url, access_type, status) on public.contents to authenticated;
grant insert (content_id, youtube_url) on public.content_sources to authenticated;
grant insert (creator_id, name, description, price_xaf, duration_days, status) on public.offers to authenticated;
grant insert (offer_id, content_id) on public.offer_contents to authenticated;
grant insert (reporter_id, content_id, creator_id, reason, description) on public.reports to authenticated;
grant insert (user_id, phone) on public.private_profiles to authenticated;

grant update (display_name, avatar_url, bio) on public.profiles to authenticated;
grant update (category_id, title, description, thumbnail_url, access_type, status) on public.contents to authenticated;
grant update (youtube_url) on public.content_sources to authenticated;
grant update (name, description, price_xaf, duration_days, status) on public.offers to authenticated;
grant update (is_read, read_at) on public.notifications to authenticated;
grant update (phone) on public.private_profiles to authenticated;

grant delete on public.contents, public.offers, public.offer_contents to authenticated;

-- Fonctions appelées par les clients.
grant execute on function public.is_admin(), public.is_finance_or_admin() to anon, authenticated;
-- Fonctions pures, nécessaires aux triggers exécutés avec les droits de l'appelant.
grant execute on function public.extract_youtube_id(text), public.normalize_cm_phone(text) to anon, authenticated;
grant execute on function public.get_content_source(uuid), public.search_contents(text, uuid, public.content_access, integer, integer) to anon, authenticated;
grant execute on function public.request_creator_withdrawal(bigint, varchar, text),
                          public.update_my_creator_profile(text, text),
                          public.creator_dashboard() to authenticated;
grant execute on function public.review_creator_request(uuid, public.creator_status, text),
                          public.process_withdrawal(uuid, text, text, text),
                          public.admin_set_creator_status(uuid, public.creator_status, text),
                          public.admin_moderate_content(uuid, public.content_status, text),
                          public.admin_review_report(uuid, text, text),
                          public.admin_set_account_suspension(uuid, boolean, text),
                          public.admin_save_category(uuid, text, text, text, boolean),
                          public.admin_set_setting(text, numeric),
                          public.admin_dashboard() to authenticated;  -- chaque fonction vérifie le rôle dans son corps

-- Réservé au backend (Edge Functions avec service_role, jamais le client).
grant execute on function public.create_pending_payment(uuid, uuid, text, text, text),
                          public.process_payment_webhook(text, public.payment_status, jsonb),
                          public.expire_overdue_subscriptions(),
                          public.expire_stale_payments(),
                          public.setting_number(text, numeric) to service_role;

-- ---------------------------------------------------------
-- 10. Temps réel : le mobile écoute l'évolution de son paiement
-- ---------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'payments') then
      alter publication supabase_realtime add table public.payments;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'subscriptions') then
      alter publication supabase_realtime add table public.subscriptions;
    end if;
  end if;
end $$;
