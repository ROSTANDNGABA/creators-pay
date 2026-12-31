-- Restaure la table consultée au démarrage de session et utilisée par les
-- contrôles de suspension, sur les bases où la phase de sécurité est incomplète.

create table if not exists public.account_flags (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  suspended_at timestamptz,
  suspended_reason text,
  updated_at timestamptz not null default now()
);

alter table public.account_flags enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'account_flags'
      and policyname = 'account_flags_owner_read'
  ) then
    create policy "account_flags_owner_read"
      on public.account_flags for select
      using (auth.uid() = user_id or public.is_admin());
  end if;
end;
$$;

grant select on public.account_flags to authenticated;

notify pgrst, 'reload schema';
