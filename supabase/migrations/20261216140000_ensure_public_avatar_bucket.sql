-- Les URL d'avatar enregistrées dans profiles.avatar_url sont des URL publiques.
-- Met aussi à jour les buckets avatars déjà présents, qu'un simple INSERT ne change pas.
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public;
