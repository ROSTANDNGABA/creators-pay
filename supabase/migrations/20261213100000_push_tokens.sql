-- Jetons de notification push (Expo). L'envoi côté serveur reste à brancher (voir docs/ARCHITECTURE.md).
create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null check (token ~ '^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$'),
  platform varchar(20),
  created_at timestamptz not null default now(),
  unique (token)
);
alter table public.push_tokens enable row level security;
create policy "push_tokens_owner_read" on public.push_tokens for select using (auth.uid() = user_id);
create policy "push_tokens_owner_insert" on public.push_tokens for insert with check (auth.uid() = user_id);
create policy "push_tokens_owner_delete" on public.push_tokens for delete using (auth.uid() = user_id);
grant select, delete on public.push_tokens to authenticated;
grant insert (user_id, token, platform) on public.push_tokens to authenticated;
create index if not exists idx_push_tokens_user on public.push_tokens (user_id);
