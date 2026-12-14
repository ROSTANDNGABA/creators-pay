-- Mini cadre de test (pgTAP n'est pas disponible dans cet environnement).
create schema if not exists test;
create table if not exists test.results (id serial primary key, name text, ok boolean, detail text);

create or replace function test.check(p_name text, p_ok boolean, p_detail text default null)
returns void language plpgsql as $$
begin
  insert into test.results (name, ok, detail) values (p_name, coalesce(p_ok, false), p_detail);
  if not coalesce(p_ok, false) then raise warning 'ECHEC : % (%)', p_name, coalesce(p_detail, ''); end if;
end $$;

create or replace function test.eq(p_name text, p_actual anyelement, p_expected anyelement)
returns void language plpgsql as $$
begin
  perform test.check(p_name, p_actual is not distinct from p_expected,
                     format('obtenu=%s attendu=%s', p_actual, p_expected));
end $$;

-- Exécute une requête et vérifie qu'elle échoue (privilège refusé, RLS, contrainte...).
create or replace function test.raises(p_name text, p_sql text, p_like text default null)
returns void language plpgsql as $$
declare v_msg text;
begin
  begin
    execute p_sql;
    perform test.check(p_name, false, 'aurait dû échouer');
    return;
  exception when others then v_msg := sqlerrm; end;
  perform test.check(p_name, p_like is null or v_msg ilike '%' || p_like || '%', v_msg);
end $$;

-- Une requête qui ne doit modifier aucune ligne (RLS filtrant silencieusement).
create or replace function test.affects_nothing(p_name text, p_sql text)
returns void language plpgsql as $$
declare n bigint;
begin
  execute p_sql;
  get diagnostics n = row_count;
  perform test.check(p_name, n = 0, 'lignes modifiées=' || n);
exception when others then
  perform test.check(p_name, true, 'refusé : ' || sqlerrm);
end $$;

create or replace function test.login(p_uid uuid, p_role text default 'authenticated', p_app_role text default null)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_uid, 'role', p_role, 'app_metadata', case when p_app_role is null then '{}'::json else json_build_object('role', p_app_role) end)::text, true);
  perform set_config('role', p_role, true);
end $$;

create or replace function test.anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
end $$;

create or replace function test.service() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  perform set_config('role', 'service_role', true);
end $$;

create or replace function test.reset() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

grant usage on schema test to anon, authenticated, service_role;
grant all on all tables in schema test to anon, authenticated, service_role;
grant all on all sequences in schema test to anon, authenticated, service_role;
grant execute on all functions in schema test to anon, authenticated, service_role;
