-- Répare les objets de la migration phase1 absents du projet distant (état partiel).
-- Uniquement des créations : aucune fonction plus récente n est remplacée.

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

-- Données privées
create table if not exists public.private_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  phone varchar(20) check (phone is null or phone ~ '^2376[0-9]{8}$'),
  updated_at timestamptz not null default now()
);
alter table public.private_profiles enable row level security;
drop policy if exists "private_profiles_owner_read" on public.private_profiles;
drop policy if exists "private_profiles_owner_insert" on public.private_profiles;
drop policy if exists "private_profiles_owner_update" on public.private_profiles;
create policy "private_profiles_owner_read" on public.private_profiles for select using (auth.uid() = user_id or public.is_admin());
create policy "private_profiles_owner_insert" on public.private_profiles for insert with check (auth.uid() = user_id);
create policy "private_profiles_owner_update" on public.private_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select on public.private_profiles to authenticated;
grant insert (user_id, phone) on public.private_profiles to authenticated;
grant update (phone) on public.private_profiles to authenticated;

-- Triggers de mise à jour de updated_at
do $$
declare t text;
begin
  foreach t in array array['profiles','creators','offers','subscriptions','payments','contents','private_profiles','account_flags'] loop
    execute format('drop trigger if exists trg_touch_%1$s on public.%1$s', t);
    execute format('create trigger trg_touch_%1$s before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Droits d exécution des fonctions réparées
grant execute on function public.normalize_cm_phone(text) to anon, authenticated;
grant execute on function public.setting_number(text, numeric) to service_role;
grant execute on function public.admin_set_creator_status(uuid, public.creator_status, text),
                      public.admin_moderate_content(uuid, public.content_status, text),
                      public.admin_review_report(uuid, text, text),
                      public.admin_set_account_suspension(uuid, boolean, text),
                      public.admin_save_category(uuid, text, text, text, boolean),
                      public.admin_set_setting(text, numeric),
                      public.admin_dashboard() to authenticated;
grant execute on function public.expire_stale_payments() to service_role;

notify pgrst, 'reload schema';
