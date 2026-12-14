-- Rejoue exactement les écritures émises par l'application mobile (src/services/*) avec les droits
-- d'un utilisateur / d'un créateur : si une colonne n'est pas accordée, ce test échoue.
begin;
select test.login('aaaaaaaa-0000-0000-0000-000000000005');
update public.profiles set display_name = 'Nouveau nom', bio = 'Bio' where id = 'aaaaaaaa-0000-0000-0000-000000000005';
select test.eq('profil modifié', (select display_name from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000005'), 'Nouveau nom');
insert into public.creators (user_id, username, description) values ('aaaaaaaa-0000-0000-0000-000000000005', 'user2_creator', 'Ma chaîne');
insert into public.creator_requests (user_id, motivation, portfolio_url) values ('aaaaaaaa-0000-0000-0000-000000000005', 'Je crée des tutoriels', null);
select test.eq('demande créateur : statut pending par défaut', (select status::text from public.creators where user_id = 'aaaaaaaa-0000-0000-0000-000000000005'), 'pending');
select test.eq('demande créateur : visible par son auteur', (select count(*) from public.creator_requests)::int, 1);
select test.raises('créateur en attente : pas de contenu',
  $$insert into public.contents (creator_id, title, status) values ((select id from public.creators where user_id = 'aaaaaaaa-0000-0000-0000-000000000005'), 'x', 'draft')$$, 'row-level security');
select test.reset();

-- approbation par l'admin via la RPC
select test.login('aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'admin');
select test.eq('admin : approuve le créateur', (public.admin_set_creator_status((select id from public.creators where username = 'user2_creator'), 'approved') ->> 'ok'), 'true');
select test.reset();

-- parcours de création de contenu, comme contentService.createCreatorContent + offerService
select test.login('aaaaaaaa-0000-0000-0000-000000000005');
insert into public.contents (creator_id, category_id, title, description, thumbnail_url, access_type, status)
  values ((select id from public.creators where username = 'user2_creator'), null, 'Mon cours', 'Desc', 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg', 'paid', 'draft');
insert into public.content_sources (content_id, youtube_url) values ((select id from public.contents where title = 'Mon cours'), 'https://youtu.be/dQw4w9WgXcQ');
update public.contents set status = 'published' where title = 'Mon cours';
select test.check('contenu publié : published_at posé par trigger', (select published_at is not null from public.contents where title = 'Mon cours'));
select test.eq('contenu payant : identifiant YouTube non exposé dans contents', (select youtube_video_id::text from public.contents where title = 'Mon cours'), null::text);
select test.eq('propriétaire : lit sa source', (select youtube_video_id::text from public.content_sources where content_id = (select id from public.contents where title = 'Mon cours')), 'dQw4w9WgXcQ');
insert into public.offers (creator_id, name, description, price_xaf, duration_days, status)
  values ((select id from public.creators where username = 'user2_creator'), 'Mensuel', null, 3000, 30, 'draft');
insert into public.offer_contents (offer_id, content_id) values ((select id from public.offers where name = 'Mensuel'), (select id from public.contents where title = 'Mon cours'));
update public.offers set status = 'active' where name = 'Mensuel';
select test.eq('offre activée', (select status::text from public.offers where name = 'Mensuel'), 'active');
select test.raises('offre active à prix < 100 XAF refusée', $$update public.offers set price_xaf = 50 where name = 'Mensuel'$$, 'offers_active_price_check');
update public.contents set status = 'draft' where title = 'Mon cours';
select test.eq('dépublication : brouillon', (select status::text from public.contents where title = 'Mon cours'), 'draft');
update public.contents set status = 'published' where title = 'Mon cours';
select test.reset();

-- modération : le créateur ne peut pas republier un contenu rejeté
select test.login('aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'admin');
select test.eq('admin : rejette le contenu', (public.admin_moderate_content((select id from public.contents where title = 'Mon cours'), 'rejected', 'Spam') ->> 'ok'), 'true');
select test.reset();
select test.login('aaaaaaaa-0000-0000-0000-000000000005');
select test.raises('créateur : republication d''un contenu rejeté refusée', $$update public.contents set status = 'published' where title = 'Mon cours'$$, 'rejeté');
select test.eq('créateur : notifié de la modération', (select count(*) from public.notifications where type = 'content_moderation')::int, 1);
select test.reset();

-- Notifications : marquer comme lue
select test.login('aaaaaaaa-0000-0000-0000-000000000005');
update public.notifications set is_read = true, read_at = now() where type = 'content_moderation';
select test.eq('notification lue', (select count(*) from public.notifications where is_read)::int, 1);
select test.raises('notification : modifier le titre refusé', $$update public.notifications set title = 'x'$$, 'permission denied');
select test.reset();
commit;
