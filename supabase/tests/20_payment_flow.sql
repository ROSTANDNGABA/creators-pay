begin;
-- Critère 1 : lien YouTube valide / invalide (parité avec src/utils/youtube.ts)
select test.eq('YT watch', public.extract_youtube_id('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
select test.eq('YT watch avec autres paramètres', public.extract_youtube_id('https://youtube.com/watch?list=x&v=dQw4w9WgXcQ&t=3'), 'dQw4w9WgXcQ');
select test.eq('YT youtu.be', public.extract_youtube_id('https://youtu.be/dQw4w9WgXcQ?si=abc'), 'dQw4w9WgXcQ');
select test.eq('YT shorts', public.extract_youtube_id('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
select test.eq('YT embed', public.extract_youtube_id('youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
select test.eq('YT domaine étranger rejeté', public.extract_youtube_id('https://evil.com/watch?v=dQw4w9WgXcQ'), null::text);
select test.eq('YT id trop court rejeté', public.extract_youtube_id('https://youtu.be/abc'), null::text);
select test.eq('YT vide rejeté', public.extract_youtube_id(''), null::text);
select test.eq('YT faux domaine youtube.com.evil.com', public.extract_youtube_id('https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ'), null::text);

-- Critère 2 : catalogue selon statut (le brouillon n'apparaît pas)
select test.anon();
select test.eq('catalogue anon : brouillon invisible', (select count(*) from public.contents where title = 'Brouillon secret')::int, 0);
select test.eq('search_contents : publiés seulement', (select count(*) from public.search_contents(null))::int, 2);
select test.eq('search_contents : recherche par titre', (select count(*) from public.search_contents('masterclass'))::int, 1);
select test.eq('search_contents : % littéral ne matche pas tout', (select count(*) from public.search_contents('%'))::int, 0);
select test.eq('search_contents : brouillon introuvable', (select count(*) from public.search_contents('secret'))::int, 0);
select test.reset();

-- Critère 5 : contenu payant non accessible sans abonnement actif
select test.anon();
select test.eq('anon : lien gratuit accessible', (select count(*) from public.get_content_source('cccccccc-0000-0000-0000-000000000001'))::int, 1);
select test.eq('anon : lien payant refusé', (select count(*) from public.get_content_source('cccccccc-0000-0000-0000-000000000002'))::int, 0);
select test.reset();
select test.login('aaaaaaaa-0000-0000-0000-000000000004');
select test.eq('user1 sans abonnement : lien payant refusé', (select count(*) from public.get_content_source('cccccccc-0000-0000-0000-000000000002'))::int, 0);
select test.eq('user1 : brouillon payant refusé', (select count(*) from public.get_content_source('cccccccc-0000-0000-0000-000000000003'))::int, 0);
select test.reset();

-- Critère 3 : initiation d'un paiement (service_role uniquement)
select test.service();
create temp table t1 as select public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000004', 'dddddddd-0000-0000-0000-000000000001', 'mock', '677 12 34 56', 'idem-1') as r;
select test.reset();
select test.eq('initiation : ok', (select r ->> 'ok' from t1), 'true');
select test.eq('initiation : payments pending', (select status::text from public.payments where provider_reference = (select r ->> 'provider_reference' from t1)), 'pending');
select test.eq('initiation : montant = prix de l''offre (jamais fourni par le client)', (select amount_xaf from public.payments where provider_reference = (select r ->> 'provider_reference' from t1)), 5000::bigint);
select test.eq('initiation : souscription pending, pas active', (select status::text from public.subscriptions where id = ((select r ->> 'subscription_id' from t1)::uuid)), 'pending');
select test.eq('initiation : numéro complet non stocké', (select (provider_response ->> 'phone_last4') from public.payments where provider_reference = (select r ->> 'provider_reference' from t1)), '3456');

-- Une souscription en attente ne donne PAS accès
select test.login('aaaaaaaa-0000-0000-0000-000000000004');
select test.eq('paiement pending : lien payant toujours refusé', (select count(*) from public.get_content_source('cccccccc-0000-0000-0000-000000000002'))::int, 0);
select test.reset();

-- Anti-doublon et idempotence d'initiation
select test.service();
select test.eq('même clé d''idempotence : paiement réutilisé',
  (public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000004', 'dddddddd-0000-0000-0000-000000000001', 'mock', '677123456', 'idem-1') ->> 'payment_id'),
  (select r ->> 'payment_id' from t1));
select test.eq('autre clé, paiement pending récent : réutilisé',
  (public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000004', 'dddddddd-0000-0000-0000-000000000001', 'mock', '677123456', 'idem-2') ->> 'reused'), 'true');
select test.eq('numéro invalide refusé', (public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000005', 'dddddddd-0000-0000-0000-000000000001', 'mock', '12345', null) ->> 'code'), 'invalid_phone');
select test.eq('fournisseur inconnu refusé', (public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000005', 'dddddddd-0000-0000-0000-000000000001', 'paypal', '677123456', null) ->> 'code'), 'invalid_provider');
select test.eq('offre inexistante refusée', (public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000005', gen_random_uuid(), 'mock', '677123456', null) ->> 'code'), 'offer_unavailable');
select test.reset();

-- Offre inactive
update public.offers set status = 'archived' where id = 'dddddddd-0000-0000-0000-000000000001';
select test.service();
select test.eq('offre inactive refusée', (public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000005', 'dddddddd-0000-0000-0000-000000000001', 'mock', '677123456', null) ->> 'code'), 'offer_unavailable');
select test.reset();
update public.offers set status = 'active' where id = 'dddddddd-0000-0000-0000-000000000001';

-- Scénario financier : 5000 XAF, commission 15 % => portefeuille +4250 ; rejeu => aucun changement
select test.service();
create temp table w1 as select public.process_payment_webhook((select r ->> 'provider_reference' from t1), 'succeeded', '{"tx":"MOCK-1"}') as r;
select test.reset();
select test.eq('webhook : succès', (select r ->> 'ok' from w1), 'true');
select test.eq('commission 750', (select (r ->> 'commission_xaf')::int from w1), 750);
select test.eq('net créateur 4250', (select (r ->> 'creator_net_xaf')::int from w1), 4250);
select test.eq('portefeuille disponible = 4250', (select available_balance from public.creator_wallets where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a'), 4250::bigint);
select test.eq('2 lignes transactions (payment, commission)', (select count(*) from public.transactions where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a')::int, 2);
select test.eq('abonnement actif', (select status::text from public.subscriptions where id = ((select r ->> 'subscription_id' from t1)::uuid)), 'active');
select test.check('abonnement : expiration à 30 jours', (select expires_at between now() + interval '29 days 23 hours' and now() + interval '30 days 1 hour' from public.subscriptions where id = ((select r ->> 'subscription_id' from t1)::uuid)));

select test.service();
create temp table w2 as select public.process_payment_webhook((select r ->> 'provider_reference' from t1), 'succeeded', '{"tx":"MOCK-1"}') as r;
create temp table w3 as select public.process_payment_webhook((select r ->> 'provider_reference' from t1), 'failed', '{}') as r;
select test.reset();
select test.eq('rejeu identique : already_processed', (select r ->> 'already_processed' from w2), 'true');
select test.eq('rejeu : portefeuille inchangé', (select available_balance from public.creator_wallets where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a'), 4250::bigint);
select test.eq('rejeu : toujours une seule commission', (select count(*) from public.commissions)::int, 1);
select test.eq('rejeu : toujours 2 transactions', (select count(*) from public.transactions where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a')::int, 2);
select test.eq('webhook failed tardif ignoré (paiement reste succeeded)', (select status::text from public.payments where provider_reference = (select r ->> 'provider_reference' from t1)), 'succeeded');
select test.eq('webhook failed tardif : abonnement reste actif', (select status::text from public.subscriptions where id = ((select r ->> 'subscription_id' from t1)::uuid)), 'active');
select test.eq('webhook inconnu', (select public.process_payment_webhook('CP-inconnu', 'succeeded', '{}') ->> 'error' from (select test.service()) x), 'payment_not_found');
select test.reset();

-- Critère 5 (suite) : abonnement actif => lien accessible ; critère 4 : l'activation vient du webhook
select test.login('aaaaaaaa-0000-0000-0000-000000000004');
select test.eq('abonné actif : lien payant accessible', (select count(*) from public.get_content_source('cccccccc-0000-0000-0000-000000000002'))::int, 1);
select test.eq('abonné : notification reçue', (select count(*) from public.notifications where type = 'payment_succeeded')::int, 1);
select test.reset();
select test.login('aaaaaaaa-0000-0000-0000-000000000005');
select test.eq('user2 (non abonné) : lien payant refusé', (select count(*) from public.get_content_source('cccccccc-0000-0000-0000-000000000002'))::int, 0);
select test.reset();
select test.service();
select test.eq('déjà abonné : refus', (public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000004', 'dddddddd-0000-0000-0000-000000000001', 'mock', '677123456', null) ->> 'code'), 'already_subscribed');
select test.reset();

-- Expiration
update public.subscriptions set starts_at = now() - interval '31 days', expires_at = now() - interval '1 minute' where id = (select r ->> 'subscription_id' from t1)::uuid;
select test.service();
select test.eq('expire_overdue_subscriptions : 1 abonnement', public.expire_overdue_subscriptions(), 1);
select test.reset();
select test.login('aaaaaaaa-0000-0000-0000-000000000004');
select test.eq('abonnement expiré : lien payant refusé', (select count(*) from public.get_content_source('cccccccc-0000-0000-0000-000000000002'))::int, 0);
select test.eq('notification d''expiration', (select count(*) from public.notifications where type = 'subscription_expired')::int, 1);
select test.reset();

-- Échec et annulation
select test.service();
create temp table t2 as select public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000005', 'dddddddd-0000-0000-0000-000000000001', 'mock', '699111222', null) as r;
select public.process_payment_webhook((select r ->> 'provider_reference' from t2), 'failed', '{}');
select test.reset();
select test.eq('échec : paiement failed', (select status::text from public.payments where provider_reference = (select r ->> 'provider_reference' from t2)), 'failed');
select test.eq('échec : souscription annulée', (select status::text from public.subscriptions where id = ((select r ->> 'subscription_id' from t2)::uuid)), 'cancelled');
select test.eq('échec : portefeuille inchangé', (select available_balance from public.creator_wallets where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a'), 4250::bigint);
select test.service();
create temp table t3 as select public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000005', 'dddddddd-0000-0000-0000-000000000001', 'mock', '699111222', null) as r;
select test.eq('retry après échec : nouveau paiement', (select r ->> 'reused' from t3), 'false');
-- paiement bloqué : expiration à 30 min
update public.payments set created_at = now() - interval '40 minutes' where provider_reference = (select r ->> 'provider_reference' from t3);
select test.eq('expire_stale_payments : 1', public.expire_stale_payments(), 1);
select test.reset();
select test.eq('paiement bloqué : annulé', (select status::text from public.payments where provider_reference = (select r ->> 'provider_reference' from t3)), 'cancelled');

-- Limitation de tentatives (5 par 10 minutes)
select test.service();
do $$ declare i int; r jsonb; begin
  for i in 1..6 loop
    r := public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000005', 'dddddddd-0000-0000-0000-000000000001', 'mock', '699111222', 'rl-' || i);
    if i < 6 and (r ->> 'ok') = 'false' and (r ->> 'code') = 'rate_limited' then null; end if;
    -- chaque tentative réutilise le paiement pending ; on force la finalisation pour compter des tentatives distinctes
    if (r ->> 'ok') = 'true' and (r ->> 'reused') = 'false' then
      perform public.process_payment_webhook(r ->> 'provider_reference', 'failed', '{}');
    end if;
  end loop;
  perform test.check('limitation de tentatives atteinte', (r ->> 'code') = 'rate_limited', r::text);
end $$;
select test.reset();

-- Retrait : 4000 sur 4250 => 250 restants
select test.login('aaaaaaaa-0000-0000-0000-000000000003');
select test.eq('retrait sous le minimum refusé', (public.request_creator_withdrawal(500, 'mtn_momo', '699000003') ->> 'code'), 'below_minimum');
select test.eq('retrait méthode invalide', (public.request_creator_withdrawal(2000, 'paypal', '699000003') ->> 'code'), 'invalid_method');
select test.eq('retrait numéro invalide', (public.request_creator_withdrawal(2000, 'mtn_momo', 'abc') ->> 'code'), 'invalid_phone');
select test.eq('retrait solde insuffisant', (public.request_creator_withdrawal(9000, 'mtn_momo', '699000003') ->> 'code'), 'insufficient_funds');
create temp table wd1 as select public.request_creator_withdrawal(4000, 'mtn_momo', '699000003') as r;
select test.eq('retrait 4000 accepté', (select r ->> 'ok' from wd1), 'true');
select test.eq('solde disponible = 250', (select available_balance from public.creator_wallets where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a'), 250::bigint);
select test.eq('solde en attente = 4000', (select pending_balance from public.creator_wallets where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a'), 4000::bigint);
select test.eq('créateur ne peut pas traiter son propre retrait', (public.process_withdrawal(((select r ->> 'withdrawal_id' from wd1)::uuid), 'pay', null, null) ->> 'ok'), 'false');
select test.eq('dashboard : net total 4250', (public.creator_dashboard() -> 'totals' ->> 'net_xaf')::int, 4250);
select test.eq('dashboard : commission 750', (public.creator_dashboard() -> 'totals' ->> 'commission_xaf')::int, 750);
select test.eq('dashboard : brut 5000', (public.creator_dashboard() -> 'totals' ->> 'gross_xaf')::int, 5000);
select test.eq('dashboard : série de 30 jours', jsonb_array_length(public.creator_dashboard() -> 'series_30d'), 30);
select test.reset();

-- Critère 6 : l'admin voit toutes les transactions, le créateur les siennes seulement
select test.login('aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'admin');
select test.check('admin : voit tous les paiements', (select count(*) from public.payments) >= 3);
select test.eq('admin : voit les commissions', (select count(*) from public.commissions)::int, 1);
select test.eq('admin dashboard : brut 5000', (public.admin_dashboard() ->> 'gross_xaf')::int, 5000);
select test.eq('admin : approuve le retrait', (public.process_withdrawal(((select r ->> 'withdrawal_id' from wd1)::uuid), 'approve', null, null) ->> 'ok'), 'true');
select test.eq('admin : paie le retrait', (public.process_withdrawal(((select r ->> 'withdrawal_id' from wd1)::uuid), 'pay', null, 'MOMO-77') ->> 'ok'), 'true');
select test.eq('admin : double paiement refusé', (public.process_withdrawal(((select r ->> 'withdrawal_id' from wd1)::uuid), 'pay', null, null) ->> 'ok'), 'false');
select test.check('audit_logs : actions admin tracées', (select count(*) from public.audit_logs where action like 'process_withdrawal_%') = 2);
select test.eq('admin : commission 20 % acceptée', (public.admin_set_setting('commission_rate', 20) ->> 'ok'), 'true');
select test.eq('admin : commission 80 % refusée', (public.admin_set_setting('commission_rate', 80) ->> 'ok'), 'false');
select test.reset();
select test.login('aaaaaaaa-0000-0000-0000-000000000003');
select test.eq('créateur : voit uniquement ses transactions', (select count(distinct creator_id) from public.transactions)::int, 1);
select test.eq('portefeuille après versement : pending 0', (select pending_balance from public.creator_wallets where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a'), 0::bigint);
select test.reset();

-- Nouveau taux appliqué côté SQL au prochain paiement : 20 % de 5000 = 1000
select test.service();
create temp table t4 as select public.create_pending_payment('aaaaaaaa-0000-0000-0000-000000000004', 'dddddddd-0000-0000-0000-000000000001', 'mock', '677123456', null) as r;
select test.eq('nouveau taux 20 %: net 4000', (public.process_payment_webhook((select r ->> 'provider_reference' from t4), 'succeeded', '{}') ->> 'creator_net_xaf')::int, 4000);
select test.reset();

-- Rejet de retrait : recrédité
select test.login('aaaaaaaa-0000-0000-0000-000000000003');
create temp table wd2 as select public.request_creator_withdrawal(2000, 'orange_money', '699000003') as r;
select test.reset();
select test.login('aaaaaaaa-0000-0000-0000-000000000002', 'authenticated', 'finance');
select test.eq('finance : rejette le retrait', (public.process_withdrawal(((select r ->> 'withdrawal_id' from wd2)::uuid), 'reject', 'Numéro erroné', null) ->> 'ok'), 'true');
select test.reset();
select test.eq('retrait rejeté : solde recrédité (250+4000)', (select available_balance from public.creator_wallets where creator_id = 'bbbbbbbb-0000-0000-0000-00000000000a'), 4250::bigint);

-- Concurrence minimale : unicité provider_reference
select test.raises('provider_reference unique',
  $$insert into public.payments (user_id, provider, provider_reference, amount_xaf, status) select user_id, provider, provider_reference, amount_xaf, 'pending' from public.payments limit 1$$, 'duplicate key');
select test.raises('montant positif exigé',
  $$insert into public.payments (user_id, provider, amount_xaf, status) values ('aaaaaaaa-0000-0000-0000-000000000004', 'mock', 0, 'pending')$$);
commit;
