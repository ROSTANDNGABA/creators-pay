-- Répare l'enregistrement des sources YouTube sur les bases où la phase 1
-- n'a pas été appliquée. L'identifiant vidéo est extrait côté base.

begin;

create or replace function public.extract_youtube_id(p_url text)
returns text
language sql
immutable
set search_path = ''
as $$
  select (regexp_match(
    btrim(coalesce(p_url, '')),
    '^(?:https?://)?(?:www[.]|m[.])?(?:youtube[.]com/(?:watch[?](?:.*&)?v=|embed/|shorts/|live/)|youtu[.]be/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$'
  ))[1];
$$;

grant execute on function public.extract_youtube_id(text) to authenticated;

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
    if new.creator_id is distinct from old.creator_id then
      raise exception 'Le propriétaire d''un contenu ne peut pas changer.' using errcode = '42501';
    end if;
    if old.status = 'rejected'
       and new.status <> 'rejected'
       and auth.uid() is not null
       and not public.is_admin() then
      raise exception 'Contenu rejeté par la modération : republication impossible.' using errcode = '42501';
    end if;
  end if;

  if new.status = 'published'
     and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := now();
  end if;

  if new.access_type = 'paid' then
    new.youtube_video_id := null;
  else
    new.youtube_video_id := (
      select cs.youtube_video_id
      from public.content_sources cs
      where cs.content_id = new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_contents_guard on public.contents;
create trigger trg_contents_guard
  before insert or update on public.contents
  for each row execute function public.contents_guard();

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
create trigger trg_content_sources_guard
  before insert or update on public.content_sources
  for each row execute function public.content_sources_guard();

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
create trigger trg_content_sources_sync
  after insert or update on public.content_sources
  for each row execute function public.content_sources_sync();

-- Droits restreints nécessaires aux deux parcours mobiles (RLS reste active).
grant insert (creator_id, category_id, title, description, thumbnail_url, access_type, status)
  on public.contents to authenticated;
grant update (category_id, title, description, thumbnail_url, access_type, status)
  on public.contents to authenticated;
grant insert (content_id, youtube_url) on public.content_sources to authenticated;
grant update (youtube_url) on public.content_sources to authenticated;
grant insert (creator_id, name, description, price_xaf, duration_days, status)
  on public.offers to authenticated;
grant update (name, description, price_xaf, duration_days, status)
  on public.offers to authenticated;
grant insert (offer_id, content_id) on public.offer_contents to authenticated;

notify pgrst, 'reload schema';

commit;
