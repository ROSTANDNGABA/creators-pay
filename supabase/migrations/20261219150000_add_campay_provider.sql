-- Ajoute CamPay aux fournisseurs autorisés. Le paiement reste pending jusqu'à
-- la confirmation signée puis vérifiée par l'API CamPay.
alter table public.payments drop constraint if exists payments_provider_check;
alter table public.payments
  add constraint payments_provider_check
  check (provider in ('mock', 'mtn_momo', 'orange_money', 'cinetpay', 'notchpay', 'campay'));

create or replace function public.create_pending_payment(
  p_user_id uuid,
  p_offer_id uuid,
  p_provider text,
  p_phone text,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_offer public.offers%rowtype;
  v_creator_status public.creator_status;
  v_phone text := public.normalize_cm_phone(p_phone);
  v_payment public.payments%rowtype;
  v_sub_id uuid;
  v_reference text;
  v_suspended timestamptz;
begin
  if p_user_id is null or p_offer_id is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_request', 'error', 'Requête invalide.');
  end if;
  if p_provider is null or p_provider not in ('mock', 'mtn_momo', 'orange_money', 'cinetpay', 'notchpay', 'campay') then
    return jsonb_build_object('ok', false, 'code', 'invalid_provider', 'error', 'Moyen de paiement non supporté.');
  end if;
  if v_phone is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_phone', 'error', 'Numéro Mobile Money invalide (9 chiffres commençant par 6).');
  end if;

  if p_idempotency_key is not null then
    select * into v_payment from public.payments where idempotency_key = p_idempotency_key;
    if found then
      if v_payment.user_id <> p_user_id then
        return jsonb_build_object('ok', false, 'code', 'idempotency_conflict', 'error', 'Clé d''idempotence déjà utilisée.');
      end if;
      return jsonb_build_object('ok', true, 'reused', true, 'payment_id', v_payment.id,
        'subscription_id', v_payment.subscription_id, 'provider_reference', v_payment.provider_reference,
        'amount_xaf', v_payment.amount_xaf, 'status', v_payment.status);
    end if;
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    return jsonb_build_object('ok', false, 'code', 'unknown_user', 'error', 'Utilisateur introuvable.');
  end if;
  select suspended_at into v_suspended from public.account_flags where user_id = p_user_id;
  if v_suspended is not null then
    return jsonb_build_object('ok', false, 'code', 'account_suspended', 'error', 'Compte suspendu.');
  end if;

  select o.* into v_offer from public.offers o where o.id = p_offer_id and o.status = 'active';
  if not found then
    return jsonb_build_object('ok', false, 'code', 'offer_unavailable', 'error', 'Offre introuvable ou inactive.');
  end if;
  select status into v_creator_status from public.creators where id = v_offer.creator_id;
  if v_creator_status is distinct from 'approved' then
    return jsonb_build_object('ok', false, 'code', 'offer_unavailable', 'error', 'Offre introuvable ou inactive.');
  end if;
  if exists (select 1 from public.subscriptions where user_id = p_user_id and offer_id = p_offer_id and status = 'active') then
    return jsonb_build_object('ok', false, 'code', 'already_subscribed', 'error', 'Vous êtes déjà abonné à cette offre.');
  end if;

  select p.* into v_payment
  from public.payments p
  join public.subscriptions s on s.id = p.subscription_id
  where p.user_id = p_user_id and s.offer_id = p_offer_id
    and p.status = 'pending' and p.created_at > now() - interval '15 minutes'
  order by p.created_at desc limit 1;
  if found then
    return jsonb_build_object('ok', true, 'reused', true, 'payment_id', v_payment.id,
      'subscription_id', v_payment.subscription_id, 'provider_reference', v_payment.provider_reference,
      'amount_xaf', v_payment.amount_xaf, 'status', v_payment.status);
  end if;

  if (select count(*) from public.payments where user_id = p_user_id and created_at > now() - interval '10 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'code', 'rate_limited', 'error', 'Trop de tentatives. Réessayez dans quelques minutes.');
  end if;

  v_reference := 'CP-' || to_char(now() at time zone 'utc', 'YYYYMMDDHH24MISS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
  begin
    insert into public.subscriptions (user_id, offer_id, status)
    values (p_user_id, p_offer_id, 'pending') returning id into v_sub_id;
    insert into public.payments (user_id, subscription_id, provider, provider_reference, idempotency_key,
                                 amount_xaf, status, provider_response)
    values (p_user_id, v_sub_id, p_provider, v_reference, coalesce(p_idempotency_key, v_reference),
            v_offer.price_xaf, 'pending',
            jsonb_build_object('phone_last4', right(v_phone, 4), 'mode', p_provider))
    returning * into v_payment;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'duplicate_in_progress', 'error', 'Un paiement est déjà en cours pour cette offre.');
  end;

  return jsonb_build_object('ok', true, 'reused', false, 'payment_id', v_payment.id, 'subscription_id', v_sub_id,
    'provider_reference', v_reference, 'amount_xaf', v_payment.amount_xaf, 'status', v_payment.status);
end;
$$;
