-- =========================================================
-- CREATORS PAY
-- Migration 2 : Sécurisation des sources YouTube, politiques créateur,
--               fonctions RPC transactionnelles (paiement, retrait, accès)
-- =========================================================

-- 1. Rendre youtube_url nullable sur contents (les métadonnées publiques
--    restent dans contents, l'URL protégée va dans content_sources).
alter table public.contents
  alter column youtube_url drop not null;

-- 2. Table content_sources : stocke l'URL YouTube protégée séparément
create table if not exists public.content_sources (
  content_id uuid primary key
    references public.contents(id) on delete cascade,
  youtube_url text not null,
  youtube_video_id varchar(30) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.content_sources enable row level security;

-- Seul le créateur propriétaire ou un admin peut lire/écrire directement content_sources.
-- Les utilisateurs normaux passent par la RPC get_content_source(p_content_id).
create policy "content_sources_owner_or_admin_read"
on public.content_sources for select
using (
  exists (
    select 1
    from public.contents ct
    join public.creators c on c.id = ct.creator_id
    where ct.id = content_id
      and c.user_id = auth.uid()
  )
  or public.is_admin()
);

create policy "content_sources_creator_insert"
on public.content_sources for insert
with check (
  exists (
    select 1
    from public.contents ct
    join public.creators c on c.id = ct.creator_id
    where ct.id = content_id
      and c.user_id = auth.uid()
      and c.status = 'approved'
  )
);

create policy "content_sources_creator_update"
on public.content_sources for update
using (
  exists (
    select 1
    from public.contents ct
    join public.creators c on c.id = ct.creator_id
    where ct.id = content_id
      and c.user_id = auth.uid()
      and c.status = 'approved'
  )
)
with check (
  exists (
    select 1
    from public.contents ct
    join public.creators c on c.id = ct.creator_id
    where ct.id = content_id
      and c.user_id = auth.uid()
      and c.status = 'approved'
  )
);

-- Migrer d'éventuelles URLs déjà présentes dans contents vers content_sources
insert into public.content_sources (content_id, youtube_url, youtube_video_id)
select
  id,
  youtube_url,
  coalesce(youtube_video_id, '')
from public.contents
where youtube_url is not null
on conflict (content_id) do nothing;

-- 3. Politiques manquantes pour les créateurs approuvés
create policy "contents_creator_update"
on public.contents for update
using (
  exists (
    select 1 from public.creators c
    where c.id = creator_id and c.user_id = auth.uid() and c.status = 'approved'
  )
)
with check (
  exists (
    select 1 from public.creators c
    where c.id = creator_id and c.user_id = auth.uid() and c.status = 'approved'
  )
  and status in ('draft', 'pending_review', 'published', 'archived')
);

create policy "contents_creator_delete"
on public.contents for delete
using (
  exists (
    select 1 from public.creators c
    where c.id = creator_id and c.user_id = auth.uid()
  )
);

create policy "offers_creator_update"
on public.offers for update
using (
  exists (
    select 1 from public.creators c
    where c.id = creator_id and c.user_id = auth.uid() and c.status = 'approved'
  )
)
with check (
  exists (
    select 1 from public.creators c
    where c.id = creator_id and c.user_id = auth.uid() and c.status = 'approved'
  )
);

create policy "offers_creator_delete"
on public.offers for delete
using (
  exists (
    select 1 from public.creators c
    where c.id = creator_id and c.user_id = auth.uid()
  )
);

create policy "offer_contents_creator_manage"
on public.offer_contents for all
using (
  exists (
    select 1
    from public.offers o
    join public.creators c on c.id = o.creator_id
    where o.id = offer_id and c.user_id = auth.uid() and c.status = 'approved'
  )
)
with check (
  exists (
    select 1
    from public.offers o
    join public.creators c on c.id = o.creator_id
    where o.id = offer_id and c.user_id = auth.uid() and c.status = 'approved'
  )
);

-- 4. RPC sécurisée : vérifier l'accès et renvoyer la source YouTube
create or replace function public.get_content_source(p_content_id uuid)
returns table (
  youtube_url text,
  youtube_video_id varchar(30)
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_content record;
  v_has_access boolean := false;
begin
  select
    ct.id,
    ct.creator_id,
    ct.access_type,
    ct.status,
    c.user_id as creator_user_id,
    c.status as creator_status
  into v_content
  from public.contents ct
  join public.creators c on c.id = ct.creator_id
  where ct.id = p_content_id;

  if not found then
    return;
  end if;

  -- Propriétaire ou admin : toujours autorisé
  if (v_uid is not null and v_uid = v_content.creator_user_id) or public.is_admin() then
    v_has_access := true;
  -- Contenu publié et gratuit : autorisé
  elsif v_content.status = 'published' and v_content.creator_status = 'approved' and v_content.access_type = 'free' then
    v_has_access := true;
  -- Contenu publié et payant : vérifier un abonnement actif couvrant ce contenu
  elsif v_uid is not null and v_content.status = 'published' and v_content.creator_status = 'approved' then
    select exists (
      select 1
      from public.subscriptions s
      join public.offer_contents oc on oc.offer_id = s.offer_id
      where s.user_id = v_uid
        and oc.content_id = p_content_id
        and s.status = 'active'
        and (s.expires_at is null or s.expires_at > now())
    ) into v_has_access;
  end if;

  if not v_has_access then
    return;
  end if;

  return query
  select
    cs.youtube_url,
    cs.youtube_video_id
  from public.content_sources cs
  where cs.content_id = p_content_id;
end;
$$;

grant execute on function public.get_content_source(uuid) to authenticated, anon;

-- 5. RPC transactionnelle pour traiter le webhook de paiement (idempotente)
create or replace function public.process_payment_webhook(
  p_provider_reference text,
  p_status public.payment_status,
  p_provider_response jsonb default '{}'::jsonb,
  p_commission_rate numeric default 15.00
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
  v_commission_amount bigint;
  v_creator_amount bigint;
  v_now timestamptz := now();
begin
  select *
  into v_payment
  from public.payments
  where provider_reference = p_provider_reference
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'payment_not_found');
  end if;

  -- Idempotence : si déjà finalisé, ne rien retraiter
  if v_payment.status = 'succeeded' then
    return jsonb_build_object('ok', true, 'already_processed', true, 'payment_id', v_payment.id);
  end if;

  if p_status = 'succeeded' then
    update public.payments
    set
      status = 'succeeded',
      paid_at = v_now,
      provider_response = coalesce(p_provider_response, provider_response),
      updated_at = v_now
    where id = v_payment.id;

    select * into v_sub from public.subscriptions where id = v_payment.subscription_id for update;
    if found then
      select * into v_offer from public.offers where id = v_sub.offer_id;

      update public.subscriptions
      set
        status = 'active',
        starts_at = v_now,
        expires_at = v_now + (coalesce(v_offer.duration_days, 30) || ' days')::interval,
        updated_at = v_now
      where id = v_sub.id;

      v_commission_amount := round(v_payment.amount_xaf * p_commission_rate / 100.0);
      v_creator_amount := greatest(v_payment.amount_xaf - v_commission_amount, 0);

      insert into public.commissions (
        payment_id, creator_id, gross_amount_xaf,
        commission_rate, commission_amount_xaf, creator_amount_xaf
      )
      values (
        v_payment.id, v_offer.creator_id, v_payment.amount_xaf,
        p_commission_rate, v_commission_amount, v_creator_amount
      )
      on conflict (payment_id) do nothing;

      insert into public.transactions (creator_id, payment_id, transaction_type, amount_xaf, description)
      values
        (v_offer.creator_id, v_payment.id, 'payment', v_payment.amount_xaf, 'Paiement abonnement ' || v_offer.name),
        (v_offer.creator_id, v_payment.id, 'commission', -v_commission_amount, 'Commission plateforme (' || p_commission_rate || '%)');

      insert into public.creator_wallets (creator_id, available_balance, pending_balance, updated_at)
      values (v_offer.creator_id, v_creator_amount, 0, v_now)
      on conflict (creator_id) do update
      set
        available_balance = public.creator_wallets.available_balance + excluded.available_balance,
        updated_at = v_now;

      select user_id into v_creator_user_id from public.creators where id = v_offer.creator_id;

      insert into public.notifications (user_id, title, message, type, data)
      values (
        v_payment.user_id,
        'Abonnement activé',
        'Votre paiement de ' || v_payment.amount_xaf || ' XAF a été confirmé.',
        'payment_succeeded',
        jsonb_build_object('payment_id', v_payment.id, 'subscription_id', v_sub.id)
      );

      if v_creator_user_id is not null then
        insert into public.notifications (user_id, title, message, type, data)
        values (
          v_creator_user_id,
          'Nouvel abonné',
          'Vous avez reçu ' || v_creator_amount || ' XAF net sur votre portefeuille.',
          'creator_earning',
          jsonb_build_object('payment_id', v_payment.id, 'amount_xaf', v_creator_amount)
        );
      end if;
    end if;

    return jsonb_build_object('ok', true, 'status', 'succeeded', 'payment_id', v_payment.id);
  else
    update public.payments
    set
      status = p_status,
      provider_response = coalesce(p_provider_response, provider_response),
      updated_at = v_now
    where id = v_payment.id;

    if v_payment.subscription_id is not null then
      update public.subscriptions
      set status = 'cancelled', updated_at = v_now
      where id = v_payment.subscription_id and status = 'pending';
    end if;

    return jsonb_build_object('ok', true, 'status', p_status::text, 'payment_id', v_payment.id);
  end if;
end;
$$;

-- 6. RPC transactionnelle pour demande de retrait créateur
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
  v_withdrawal_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'unauthorized');
  end if;

  if p_amount_xaf is null or p_amount_xaf < 1000 then
    return jsonb_build_object('ok', false, 'error', 'Le montant minimum de retrait est de 1 000 XAF.');
  end if;

  select * into v_creator
  from public.creators
  where user_id = v_uid and status = 'approved';

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Compte créateur non approuvé.');
  end if;

  select * into v_wallet
  from public.creator_wallets
  where creator_id = v_creator.id
  for update;

  if not found or v_wallet.available_balance < p_amount_xaf then
    return jsonb_build_object('ok', false, 'error', 'Solde disponible insuffisant.');
  end if;

  update public.creator_wallets
  set
    available_balance = available_balance - p_amount_xaf,
    pending_balance = pending_balance + p_amount_xaf,
    updated_at = now()
  where id = v_wallet.id;

  insert into public.withdrawals (
    creator_id, amount_xaf, payment_method, account_reference, status
  )
  values (
    v_creator.id, p_amount_xaf, p_payment_method, p_account_reference, 'pending'
  )
  returning id into v_withdrawal_id;

  insert into public.transactions (creator_id, transaction_type, amount_xaf, description)
  values (v_creator.id, 'payout_request', -p_amount_xaf, 'Demande de retrait (' || p_payment_method || ')');

  return jsonb_build_object('ok', true, 'withdrawal_id', v_withdrawal_id);
end;
$$;

grant execute on function public.request_creator_withdrawal(bigint, varchar, text) to authenticated;

-- 7. Catégories initiales par défaut
insert into public.categories (name, slug, description)
values
  ('Tech & Code', 'tech-code', 'Tutoriels développement, logiciels et tech'),
  ('Business & Finance', 'business-finance', 'Entrepreneuriat, finance personnelle et marketing'),
  ('Design & Créativité', 'design-creativite', 'UI/UX, graphisme, photo et vidéo'),
  ('Éducation', 'education', 'Cours, langues et formations'),
  ('Musique & Audio', 'musique-audio', 'Production musicale, beatmaking et podcasts'),
  ('Divertissement', 'divertissement', 'Vlogs, humour et culture')
on conflict (slug) do nothing;
