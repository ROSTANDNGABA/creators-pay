-- Données de base, jamais modifiées par les tests (les scénarios créent leurs propres entités).
-- Identifiants fixes pour des assertions lisibles.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'admin@test.cm',    '{"display_name":"Admin","phone":"677000001"}', '{"role":"admin"}'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'finance@test.cm',  '{"display_name":"Finance"}', '{"role":"finance"}'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'creatorA@test.cm', '{"display_name":"Creator A","phone":"+237 6 99 00 00 03"}', '{}'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'user1@test.cm',    '{"display_name":"User 1"}', '{}'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'user2@test.cm',    '{"display_name":"User 2"}', '{}'),
  ('aaaaaaaa-0000-0000-0000-000000000006', 'creatorB@test.cm', '{"display_name":"Creator B (pending)"}', '{}');

insert into public.creators (id, user_id, username, status, validated_at) values
  ('bbbbbbbb-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000003', 'creator_a', 'approved', now()),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'aaaaaaaa-0000-0000-0000-000000000006', 'creator_b', 'pending', null);
insert into public.creator_wallets (creator_id) values ('bbbbbbbb-0000-0000-0000-00000000000a');

insert into public.contents (id, creator_id, title, description, access_type, status, category_id) values
  ('cccccccc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000a', 'Intro gratuite', 'Découverte du code', 'free', 'draft', (select id from public.categories where slug = 'tech-code')),
  ('cccccccc-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-00000000000a', 'Masterclass payante', 'Cours complet', 'paid', 'draft', (select id from public.categories where slug = 'tech-code')),
  ('cccccccc-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-00000000000a', 'Brouillon secret', 'Pas encore publié', 'paid', 'draft', null);
insert into public.content_sources (content_id, youtube_url) values
  ('cccccccc-0000-0000-0000-000000000001', 'https://youtu.be/aaaaaaaaaaa'),
  ('cccccccc-0000-0000-0000-000000000002', 'https://www.youtube.com/watch?v=bbbbbbbbbbb'),
  ('cccccccc-0000-0000-0000-000000000003', 'https://youtu.be/ccccccccccc');
update public.contents set status = 'published' where id in ('cccccccc-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002');

insert into public.offers (id, creator_id, name, price_xaf, duration_days, status) values
  ('dddddddd-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000a', 'Pass 30 jours', 5000, 30, 'active');
insert into public.offer_contents (offer_id, content_id) values
  ('dddddddd-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002'),
  ('dddddddd-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000003');
