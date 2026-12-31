-- Restaure le RPC utilisé par l'onglet Explorer sur les bases où la migration
-- de recherche initiale n'a pas été appliquée.

create or replace function public.search_contents(
  p_query text default null,
  p_category_id uuid default null,
  p_access public.content_access default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  title varchar,
  description text,
  thumbnail_url text,
  access_type public.content_access,
  category_id uuid,
  creator_id uuid,
  creator_username varchar,
  creator_display_name varchar,
  creator_avatar_url text,
  published_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  select c.id, c.title, c.description, c.thumbnail_url, c.access_type,
         c.category_id, c.creator_id, cr.username, p.display_name, p.avatar_url,
         c.published_at
  from public.contents c
  join public.creators cr on cr.id = c.creator_id
  join public.profiles p on p.id = cr.user_id
  where c.status = 'published'
    and cr.status = 'approved'
    and (p_category_id is null or c.category_id = p_category_id)
    and (p_access is null or c.access_type = p_access)
    and (
      nullif(btrim(coalesce(p_query, '')), '') is null
      or to_tsvector(
        'french'::regconfig,
        coalesce(c.title, '') || ' ' || coalesce(c.description, '')
      ) @@ websearch_to_tsquery('french'::regconfig, p_query)
      or c.title ilike '%' || replace(replace(replace(btrim(p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      or cr.username ilike '%' || replace(replace(replace(btrim(p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%'
    )
  order by c.published_at desc nulls last, c.created_at desc
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0);
$$;

grant execute on function public.search_contents(text, uuid, public.content_access, integer, integer)
  to anon, authenticated;

notify pgrst, 'reload schema';
