-- Diffuse en temps réel les données consommées dans l'application mobile.
-- Les politiques RLS existantes continuent de filtrer les événements reçus.

do $$
declare
  v_table text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise notice 'Publication supabase_realtime absente; Realtime doit être activé dans Supabase.';
    return;
  end if;

  foreach v_table in array array[
    'profiles',
    'categories',
    'contents',
    'creators',
    'offers',
    'subscriptions',
    'payments',
    'creator_wallets',
    'transactions',
    'commissions',
    'withdrawals'
  ] loop
    if to_regclass(format('public.%I', v_table)) is not null
       and not exists (
         select 1
         from pg_publication_tables
         where pubname = 'supabase_realtime'
           and schemaname = 'public'
           and tablename = v_table
       ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end;
$$;
