begin;
-- ===== Critères imposés : 4 tentatives d'un client authentifié, toutes doivent échouer =====
select test.login('aaaaaaaa-0000-0000-0000-000000000004');
select test.raises('NR-a client : insérer une souscription active',
  $$insert into public.subscriptions (user_id, offer_id, status, starts_at, expires_at)
    values ('aaaaaaaa-0000-0000-0000-000000000004', 'dddddddd-0000-0000-0000-000000000001', 'active', now(), now() + interval '30 days')$$);
select test.raises('NR-b client : s''attribuer le rôle admin (auth.users)',
  $$update auth.users set raw_app_meta_data = '{"role":"admin"}' where id = 'aaaaaaaa-0000-0000-0000-000000000004'$$);
select test.raises('NR-b2 client : modifier l''identifiant de son profil',
  $$update public.profiles set id = gen_random_uuid() where id = 'aaaaaaaa-0000-0000-0000-000000000004'$$);
select test.eq('NR-c client : content_sources d''un contenu payant illisible',
  (select count(*) from public.content_sources)::int, 0);
select test.raises('NR-d client : appeler process_payment_webhook',
  $$select public.process_payment_webhook('CP-x', 'succeeded', '{}'::jsonb)$$, 'permission denied');
select test.reset();

select test.anon();
select test.raises('NR-d anon : appeler process_payment_webhook',
  $$select public.process_payment_webhook('CP-x', 'succeeded', '{}'::jsonb)$$, 'permission denied');
select test.raises('anon : appeler create_pending_payment',
  $$select public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000004', 'dddddddd-0000-0000-0000-000000000001', 'mock', '677000000', null)$$, 'permission denied');
select test.raises('anon : appeler expire_overdue_subscriptions',
  $$select public.expire_overdue_subscriptions()$$, 'permission denied');
select test.raises('anon : lire payments', $$select * from public.payments$$, 'permission denied');
select test.raises('anon : lire creator_wallets', $$select * from public.creator_wallets$$, 'permission denied');
select test.raises('anon : lire private_profiles', $$select * from public.private_profiles$$, 'permission denied');
select test.raises('anon : insérer un contenu',
  $$insert into public.contents (creator_id, title) values ('bbbbbbbb-0000-0000-0000-00000000000a', 'x')$$, 'permission denied');
select test.eq('anon : catalogue lisible (contenus publiés)', (select count(*) from public.contents)::int, 2);
select test.reset();

select test.login('aaaaaaaa-0000-0000-0000-000000000004');
select test.raises('client : expire_overdue_subscriptions', $$select public.expire_overdue_subscriptions()$$, 'permission denied');
select test.raises('client : create_pending_payment',
  $$select public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000004', 'dddddddd-0000-0000-0000-000000000001', 'mock', '677000000', null)$$, 'permission denied');
select test.raises('client : insérer un paiement',
  $$insert into public.payments (user_id, provider, amount_xaf) values ('aaaaaaaa-0000-0000-0000-000000000004', 'mock', 5000)$$, 'permission denied');
select test.raises('client : insérer une notification',
  $$insert into public.notifications (user_id, title, message) values ('aaaaaaaa-0000-0000-0000-000000000004', 'a', 'b')$$, 'permission denied');
select test.raises('client : insérer dans audit_logs', $$insert into public.audit_logs (action, entity_type) values ('x', 'y')$$, 'permission denied');
select test.raises('client : modifier platform_settings', $$update public.platform_settings set value = '{"rate": 0}'$$, 'permission denied');
select test.eq('client : platform_settings illisible', (select count(*) from public.platform_settings)::int, 0);
select test.eq('client : commissions illisibles', (select count(*) from public.commissions)::int, 0);
select test.eq('client : audit_logs illisible', (select count(*) from public.audit_logs)::int, 0);
select test.eq('client : ne voit que son private_profile', (select count(*) from public.private_profiles)::int, 1);
select test.eq('client : ne voit que ses notifications', (select count(*) from public.notifications where user_id <> 'aaaaaaaa-0000-0000-0000-000000000004')::int, 0);
select test.raises('client : devenir creator approved directement',
  $$insert into public.creators (user_id, username, status) values ('aaaaaaaa-0000-0000-0000-000000000004', 'faux', 'approved')$$, null);
select test.eq('client : review_creator_request refusé (pas admin)',
  (select (public.review_creator_request(gen_random_uuid(), 'approved', null) ->> 'ok')), 'false');
select test.eq('client : admin_set_setting refusé',
  (public.admin_set_setting('commission_rate', 0) ->> 'ok'), 'false');
select test.eq('client : admin_dashboard refusé', (public.admin_dashboard() ->> 'ok'), 'false');
select test.affects_nothing('client : modifier le profil d''un autre (aucune ligne)',
  $q$update public.profiles set display_name = 'hack' where id = 'aaaaaaaa-0000-0000-0000-000000000005'$q$);
select test.reset();

-- Créateur : droits sur ses contenus
select test.login('aaaaaaaa-0000-0000-0000-000000000003');
select test.raises('créateur : insérer un contenu directement publié',
  $$insert into public.contents (creator_id, title, status) values ('bbbbbbbb-0000-0000-0000-00000000000a', 'x', 'published')$$, 'row-level security');
select test.raises('créateur : écrire youtube_url dans contents (colonne non accordée)',
  $$insert into public.contents (creator_id, title, youtube_url) values ('bbbbbbbb-0000-0000-0000-00000000000a', 'x', 'https://youtu.be/zzzzzzzzzzz')$$, 'permission denied');
select test.raises('créateur : URL YouTube invalide refusée par la base',
  $$update public.content_sources set youtube_url = 'https://exemple.com/video' where content_id = 'cccccccc-0000-0000-0000-000000000002'$$, 'URL YouTube invalide');
select test.raises('créateur : changer le propriétaire d''un contenu',
  $$update public.contents set creator_id = 'bbbbbbbb-0000-0000-0000-00000000000b' where id = 'cccccccc-0000-0000-0000-000000000001'$$);
select test.raises('créateur : modifier le statut de son compte',
  $$update public.creators set status = 'suspended' where id = 'bbbbbbbb-0000-0000-0000-00000000000a'$$, 'permission denied');
select test.raises('créateur : créditer son portefeuille',
  $$update public.creator_wallets set available_balance = 10000000 where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a'$$, 'permission denied');
select test.reset();

-- Créateur non approuvé
select test.login('aaaaaaaa-0000-0000-0000-000000000006');
select test.raises('créateur en attente : insérer un contenu',
  $$insert into public.contents (creator_id, title) values ('bbbbbbbb-0000-0000-0000-00000000000b', 'x')$$, 'row-level security');
select test.reset();

-- Finance / admin
select test.login('aaaaaaaa-0000-0000-0000-000000000002', 'authenticated', 'finance');
select test.eq('finance : admin_dashboard autorisé', (public.admin_dashboard() ->> 'ok'), 'true');
select test.eq('finance : admin_set_setting refusé', (public.admin_set_setting('commission_rate', 5) ->> 'ok'), 'false');
select test.eq('finance : lit platform_settings', (select count(*) from public.platform_settings)::int, 3);
select test.eq('finance : audit_logs illisible', (select count(*) from public.audit_logs)::int, 0);
select test.reset();

select test.login('aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'admin');
select test.check('admin : lit audit_logs sans erreur', (select count(*) from public.audit_logs) >= 0);
select test.reset();

-- Téléphone : normalisé et privé
select test.eq('handle_new_user : téléphone normalisé', (select phone from public.private_profiles where user_id = 'aaaaaaaa-0000-0000-0000-000000000003')::text, '237699000003');
select test.eq('handle_new_user : téléphone absent => NULL', (select phone from public.private_profiles where user_id = 'aaaaaaaa-0000-0000-0000-000000000004')::text, null::text);
select test.eq('normalize_cm_phone 677 12 34 56', public.normalize_cm_phone('677 12 34 56'), '237677123456');
select test.eq('normalize_cm_phone +237677123456', public.normalize_cm_phone('+237677123456'), '237677123456');
select test.eq('normalize_cm_phone 00237...', public.normalize_cm_phone('00237677123456'), '237677123456');
select test.eq('normalize_cm_phone trop court', public.normalize_cm_phone('6771234'), null::text);
select test.eq('normalize_cm_phone fixe (commence par 2)', public.normalize_cm_phone('222123456'), null::text);
select test.eq('normalize_cm_phone lettres', public.normalize_cm_phone('67712ab56'), null::text);
select test.eq('normalize_cm_phone null', public.normalize_cm_phone(null), null::text);
commit;

begin;
select test.login('aaaaaaaa-0000-0000-0000-000000000004');
select test.raises('signalement : le client ne peut pas fixer le statut',
  $$insert into public.reports (reporter_id, content_id, reason, status) values ('aaaaaaaa-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000001', 'spam', 'actioned')$$, 'permission denied');
insert into public.reports (reporter_id, content_id, reason) values ('aaaaaaaa-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000001', 'spam');
select test.check('signalement : insertion valide', exists (select 1 from public.reports where reason = 'spam'));
select test.reset();
commit;

begin;
select test.login('aaaaaaaa-0000-0000-0000-000000000004');
insert into public.push_tokens (user_id, token, platform) values ('aaaaaaaa-0000-0000-0000-000000000004', 'ExponentPushToken[abc_DEF-123]', 'android');
select test.eq('push : le propriétaire lit son jeton', (select count(*) from public.push_tokens)::int, 1);
select test.raises('push : jeton mal formé refusé', $$insert into public.push_tokens (user_id, token) values ('aaaaaaaa-0000-0000-0000-000000000004', 'n-importe-quoi')$$, 'check');
select test.raises('push : enregistrer un jeton pour un autre utilisateur',
  $$insert into public.push_tokens (user_id, token) values ('aaaaaaaa-0000-0000-0000-000000000005', 'ExponentPushToken[zzz]')$$, 'row-level security');
select test.reset();
select test.login('aaaaaaaa-0000-0000-0000-000000000005');
select test.eq('push : jetons d''autrui invisibles', (select count(*) from public.push_tokens)::int, 0);
select test.reset();
commit;
