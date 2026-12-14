
-- =========================================================
-- CREATORS PAY
-- Migration initiale : structure de la base de données
-- PostgreSQL / Supabase
-- =========================================================

create extension if not exists pgcrypto;

-- =========================================================
-- 1. TYPES ENUMERES
-- =========================================================

create type public.creator_status as enum (
  'pending',
  'approved',
  'rejected',
  'suspended'
);

create type public.content_status as enum (
  'draft',
  'pending_review',
  'published',
  'rejected',
  'archived'
);

create type public.content_access as enum (
  'free',
  'paid'
);

create type public.offer_status as enum (
  'draft',
  'active',
  'archived'
);

create type public.subscription_status as enum (
  'pending',
  'active',
  'expired',
  'cancelled'
);

create type public.payment_status as enum (
  'pending',
  'succeeded',
  'failed',
  'cancelled'
);

create type public.withdrawal_status as enum (
  'pending',
  'approved',
  'processing',
  'paid',
  'rejected'
);

-- =========================================================
-- 2. FONCTIONS DE PERMISSIONS
-- =========================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'role' = 'admin',
    false
  );
$$;

create or replace function public.is_finance_or_admin()
returns boolean
language sql
stable
as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'role'
      in ('admin', 'finance'),
    false
  );
$$;

-- =========================================================
-- 3. PROFILS UTILISATEURS
-- =========================================================

create table public.profiles (
  id uuid primary key references auth.users(id)
    on delete cascade,

  display_name varchar(100),
  avatar_url text,
  bio text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Création automatique du profil après inscription.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      split_part(new.email, '@', 1)
    )
  );

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- =========================================================
-- 4. CREATORS
-- =========================================================

create table public.creators (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null unique
    references public.profiles(id) on delete cascade,

  username varchar(50) not null unique,
  description text,
  banner_url text,

  status public.creator_status not null default 'pending',

  validated_at timestamptz,
  validated_by uuid references public.profiles(id),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- 5. DEMANDES D'ACTIVATION CREATEUR
-- =========================================================

create table public.creator_requests (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references public.profiles(id)
    on delete cascade,

  motivation text,
  portfolio_url text,

  status public.creator_status not null default 'pending',

  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  rejection_reason text,

  created_at timestamptz not null default now()
);

-- =========================================================
-- 6. CATEGORIES
-- =========================================================

create table public.categories (
  id uuid primary key default gen_random_uuid(),

  name varchar(100) not null,
  slug varchar(120) not null unique,
  description text,
  image_url text,

  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- =========================================================
-- 7. CONTENUS
-- =========================================================

create table public.contents (
  id uuid primary key default gen_random_uuid(),

  creator_id uuid not null
    references public.creators(id) on delete cascade,

  category_id uuid
    references public.categories(id) on delete set null,

  title varchar(200) not null,
  description text,

  youtube_url text not null,
  youtube_video_id varchar(30),

  thumbnail_url text,

  access_type public.content_access not null default 'free',
  status public.content_status not null default 'draft',

  published_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- 8. OFFRES D'ABONNEMENT
-- =========================================================

create table public.offers (
  id uuid primary key default gen_random_uuid(),

  creator_id uuid not null
    references public.creators(id) on delete cascade,

  name varchar(150) not null,
  description text,

  price_xaf bigint not null default 0
    check (price_xaf >= 0),

  duration_days integer not null
    check (duration_days > 0),

  status public.offer_status not null default 'draft',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Association entre une offre et ses contenus.

create table public.offer_contents (
  offer_id uuid not null
    references public.offers(id) on delete cascade,

  content_id uuid not null
    references public.contents(id) on delete cascade,

  primary key (offer_id, content_id)
);

-- =========================================================
-- 9. ABONNEMENTS
-- =========================================================

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references public.profiles(id) on delete cascade,

  offer_id uuid not null
    references public.offers(id),

  status public.subscription_status not null default 'pending',

  starts_at timestamptz,
  expires_at timestamptz,

  auto_renew boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint valid_subscription_dates
    check (
      expires_at is null
      or starts_at is null
      or expires_at > starts_at
    )
);

-- =========================================================
-- 10. PAIEMENTS
-- =========================================================

create table public.payments (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references public.profiles(id),

  subscription_id uuid
    references public.subscriptions(id),

  provider varchar(50) not null,
  provider_reference varchar(150) unique,

  idempotency_key varchar(150) unique,

  amount_xaf bigint not null
    check (amount_xaf > 0),

  status public.payment_status not null default 'pending',

  provider_response jsonb,

  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- 11. PORTEFEUILLES CREATEURS
-- =========================================================

create table public.creator_wallets (
  id uuid primary key default gen_random_uuid(),

  creator_id uuid not null unique
    references public.creators(id) on delete cascade,

  currency varchar(3) not null default 'XAF',

  available_balance bigint not null default 0
    check (available_balance >= 0),

  pending_balance bigint not null default 0
    check (pending_balance >= 0),

  updated_at timestamptz not null default now()
);

-- =========================================================
-- 12. TRANSACTIONS FINANCIERES
-- =========================================================

create table public.transactions (
  id uuid primary key default gen_random_uuid(),

  creator_id uuid references public.creators(id),
  payment_id uuid references public.payments(id),

  transaction_type varchar(50) not null,

  amount_xaf bigint not null,
  description text,

  created_at timestamptz not null default now()
);

-- =========================================================
-- 13. COMMISSIONS
-- =========================================================

create table public.commissions (
  id uuid primary key default gen_random_uuid(),

  payment_id uuid not null
    references public.payments(id),

  creator_id uuid not null
    references public.creators(id),

  gross_amount_xaf bigint not null
    check (gross_amount_xaf >= 0),

  commission_rate numeric(5,2) not null
    check (commission_rate >= 0 and commission_rate <= 100),

  commission_amount_xaf bigint not null
    check (commission_amount_xaf >= 0),

  creator_amount_xaf bigint not null
    check (creator_amount_xaf >= 0),

  created_at timestamptz not null default now(),

  unique(payment_id)
);

-- =========================================================
-- 14. RETRAITS
-- =========================================================

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),

  creator_id uuid not null
    references public.creators(id),

  amount_xaf bigint not null
    check (amount_xaf > 0),

  payment_method varchar(50) not null,
  account_reference text not null,

  status public.withdrawal_status not null default 'pending',

  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,

  rejection_reason text,
  provider_reference varchar(150),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- 15. NOTIFICATIONS
-- =========================================================

create table public.notifications (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references public.profiles(id) on delete cascade,

  title varchar(150) not null,
  message text not null,

  type varchar(50),
  data jsonb,

  is_read boolean not null default false,
  read_at timestamptz,

  created_at timestamptz not null default now()
);

-- =========================================================
-- 16. SIGNALEMENTS
-- =========================================================

create table public.reports (
  id uuid primary key default gen_random_uuid(),

  reporter_id uuid not null
    references public.profiles(id),

  content_id uuid references public.contents(id),
  creator_id uuid references public.creators(id),

  reason varchar(100) not null,
  description text,

  status varchar(30) not null default 'pending',

  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,

  created_at timestamptz not null default now(),

  constraint report_target_required
    check (content_id is not null or creator_id is not null)
);

-- =========================================================
-- 17. JOURNAL D'AUDIT
-- =========================================================

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),

  actor_id uuid references public.profiles(id),

  action varchar(100) not null,
  entity_type varchar(100) not null,
  entity_id uuid,

  details jsonb,

  created_at timestamptz not null default now()
);

-- =========================================================
-- 18. INDEX
-- =========================================================

create index idx_creators_user
  on public.creators(user_id);

create index idx_contents_creator
  on public.contents(creator_id);

create index idx_contents_category
  on public.contents(category_id);

create index idx_contents_status
  on public.contents(status);

create index idx_offers_creator
  on public.offers(creator_id);

create index idx_subscriptions_user
  on public.subscriptions(user_id);

create index idx_subscriptions_offer
  on public.subscriptions(offer_id);

create index idx_payments_user
  on public.payments(user_id);

create index idx_payments_status
  on public.payments(status);

create index idx_notifications_user
  on public.notifications(user_id);

create index idx_withdrawals_creator
  on public.withdrawals(creator_id);

-- =========================================================
-- 19. ROW LEVEL SECURITY
-- =========================================================

alter table public.profiles enable row level security;
alter table public.creators enable row level security;
alter table public.creator_requests enable row level security;
alter table public.categories enable row level security;
alter table public.contents enable row level security;
alter table public.offers enable row level security;
alter table public.offer_contents enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.creator_wallets enable row level security;
alter table public.transactions enable row level security;
alter table public.commissions enable row level security;
alter table public.withdrawals enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;

-- Profils : lecture publique des informations de profil.
-- Chaque utilisateur ne peut modifier que son propre profil.

create policy "profiles_public_read"
on public.profiles for select
using (true);

create policy "profiles_owner_update"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- Créateurs.

create policy "creators_public_read"
on public.creators for select
using (status = 'approved' or auth.uid() = user_id or public.is_admin());

create policy "creators_owner_insert"
on public.creators for insert
with check (
  auth.uid() = user_id
  and status = 'pending'
);

create policy "creators_admin_update"
on public.creators for update
using (public.is_admin())
with check (public.is_admin());

-- Demandes d'activation.

create policy "creator_requests_owner_read"
on public.creator_requests for select
using (auth.uid() = user_id or public.is_admin());

create policy "creator_requests_owner_insert"
on public.creator_requests for insert
with check (auth.uid() = user_id and status = 'pending');

create policy "creator_requests_admin_update"
on public.creator_requests for update
using (public.is_admin())
with check (public.is_admin());

-- Catégories.

create policy "categories_active_read"
on public.categories for select
using (is_active = true or public.is_admin());

create policy "categories_admin_manage"
on public.categories for all
using (public.is_admin())
with check (public.is_admin());

-- Contenus publiés.

create policy "contents_public_read"
on public.contents for select
using (
  (status = 'published' and exists (
    select 1
    from public.creators c
    where c.id = creator_id
      and c.status = 'approved'
  ))
  or exists (
    select 1
    from public.creators c
    where c.id = creator_id
      and c.user_id = auth.uid()
  )
  or public.is_admin()
);

create policy "contents_creator_insert"
on public.contents for insert
with check (
  status = 'draft'
  and exists (
    select 1
    from public.creators c
    where c.id = creator_id
      and c.user_id = auth.uid()
      and c.status = 'approved'
  )
);

create policy "contents_admin_update"
on public.contents for update
using (public.is_admin())
with check (public.is_admin());

-- Offres.

create policy "offers_read"
on public.offers for select
using (
  status = 'active'
  or exists (
    select 1
    from public.creators c
    where c.id = creator_id
      and c.user_id = auth.uid()
  )
  or public.is_admin()
);

create policy "offers_creator_insert"
on public.offers for insert
with check (
  status = 'draft'
  and exists (
    select 1
    from public.creators c
    where c.id = creator_id
      and c.user_id = auth.uid()
      and c.status = 'approved'
  )
);

create policy "offers_admin_manage"
on public.offers for all
using (public.is_admin())
with check (public.is_admin());

-- Association offre/contenu.

create policy "offer_contents_read"
on public.offer_contents for select
using (
  exists (
    select 1 from public.offers o
    where o.id = offer_id and o.status = 'active'
  )
  or public.is_admin()
);

create policy "offer_contents_admin_manage"
on public.offer_contents for all
using (public.is_admin())
with check (public.is_admin());

-- Abonnements : consultation par leur propriétaire.

create policy "subscriptions_owner_read"
on public.subscriptions for select
using (
  auth.uid() = user_id
  or public.is_admin()
);

-- Paiements : lecture par leur propriétaire.

create policy "payments_owner_read"
on public.payments for select
using (
  auth.uid() = user_id
  or public.is_finance_or_admin()
);

-- Portefeuille.

create policy "wallet_creator_read"
on public.creator_wallets for select
using (
  exists (
    select 1 from public.creators c
    where c.id = creator_id
      and c.user_id = auth.uid()
  )
  or public.is_finance_or_admin()
);

-- Transactions.

create policy "transactions_creator_read"
on public.transactions for select
using (
  exists (
    select 1 from public.creators c
    where c.id = creator_id
      and c.user_id = auth.uid()
  )
  or public.is_finance_or_admin()
);

-- Commissions : accès financier uniquement.

create policy "commissions_finance_read"
on public.commissions for select
using (public.is_finance_or_admin());

-- Retraits.

create policy "withdrawals_creator_read"
on public.withdrawals for select
using (
  exists (
    select 1 from public.creators c
    where c.id = creator_id
      and c.user_id = auth.uid()
  )
  or public.is_finance_or_admin()
);

-- Notifications.

create policy "notifications_owner_read"
on public.notifications for select
using (auth.uid() = user_id);

create policy "notifications_owner_update"
on public.notifications for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Signalements.

create policy "reports_owner_read"
on public.reports for select
using (auth.uid() = reporter_id or public.is_admin());

create policy "reports_owner_insert"
on public.reports for insert
with check (
  auth.uid() = reporter_id
  and status = 'pending'
);

create policy "reports_admin_update"
on public.reports for update
using (public.is_admin())
with check (public.is_admin());

-- Journal d'audit.

create policy "audit_admin_read"
on public.audit_logs for select
using (public.is_admin());

-- =========================================================
-- FIN DE LA MIGRATION INITIALE
-- =========================================================
