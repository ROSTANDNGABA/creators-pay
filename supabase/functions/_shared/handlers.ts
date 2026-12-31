// Logique des Edge Functions, sans dépendance à Deno ni à supabase-js : les accès base
// passent par l'interface Db, ce qui permet de tester avec un faux client (voir tests).
import { type PaymentProvider, type PaymentOutcome, WebhookAuthError, timingSafeEqual } from "./providers.ts";

export interface Db {
  rpc(fn: string, args: Record<string, unknown>): Promise<{ data: any; error: { message: string } | null }>;
  /** Retourne l'identifiant de l'utilisateur pour un jeton d'accès, ou null. */
  userIdFromToken(token: string): Promise<string | null>;
}

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, idempotency-key",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

export async function handleInitiate(
  req: Request,
  deps: { db: Db; provider: PaymentProvider; notifyUrl?: string },
): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "Méthode non autorisée." }, 405);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const userId = token ? await deps.db.userIdFromToken(token) : null;
  if (!userId) return json({ ok: false, error: "Authentification requise." }, 401);

  let body: { offer_id?: string; phone?: string; operator?: string };
  try { body = await req.json(); } catch { return json({ ok: false, error: "Corps JSON invalide." }, 400); }
  const operator = body.operator === "orange_money" ? "orange_money" : body.operator === "mtn_momo" ? "mtn_momo" : null;
  if (!body.offer_id || !body.phone || !operator) {
    return json({ ok: false, error: "Offre, numéro et opérateur sont requis." }, 400);
  }

  // Le montant vient de la base (prix de l'offre), jamais du client.
  const { data, error } = await deps.db.rpc("create_pending_payment", {
    p_user_id: userId,
    p_offer_id: body.offer_id,
    p_provider: deps.provider.name === "mock" ? "mock" : deps.provider.name,
    p_phone: body.phone,
    p_idempotency_key: req.headers.get("idempotency-key"),
  });
  if (error) return json({ ok: false, error: "Erreur serveur." }, 500);
  if (!data?.ok) {
    const status = data?.code === "rate_limited" ? 429 : data?.code === "already_subscribed" ? 409 : 400;
    return json({ ok: false, code: data?.code, error: data?.error }, status);
  }
  if (data.reused) return json({ ok: true, ...pickPublic(data) });

  const phone = (body.phone as string).replace(/\D/g, "").replace(/^(237)?/, "237");
  const res = await deps.provider.initiate({
    reference: data.provider_reference,
    amountXaf: data.amount_xaf,
    phone,
    operator,
    description: "Abonnement Creators Pay",
    notifyUrl: deps.notifyUrl,
  });
  if (!res.ok) {
    await deps.db.rpc("process_payment_webhook", {
      p_provider_reference: data.provider_reference,
      p_status: "failed",
      p_provider_response: { stage: "initiate", error: res.error },
    });
    return json({ ok: false, code: "provider_error", error: res.error ?? "Le fournisseur a refusé la demande." }, 502);
  }
  return json({
    ok: true,
    ...pickPublic(data),
    provider_transaction_id: res.providerTransactionId ?? null,
    payment_url: res.paymentUrl ?? null,
  });
}

function pickPublic(d: any) {
  return { payment_id: d.payment_id, provider_reference: d.provider_reference, amount_xaf: d.amount_xaf, status: d.status };
}

/** Webhook : authentifie, re-vérifie auprès du fournisseur, puis crédite en SQL (idempotent). */
export async function handleWebhook(req: Request, deps: { db: Db; provider: PaymentProvider }): Promise<Response> {
  if (req.method !== "POST") return json({ ok: false, error: "Méthode non autorisée." }, 405);
  const raw = await req.text();
  let parsed;
  try {
    parsed = await deps.provider.parseWebhook(req.headers, raw);
  } catch (e) {
    if (e instanceof WebhookAuthError) return json({ ok: false, error: "Non autorisé." }, 401);
    return json({ ok: false, error: "Requête invalide." }, 400);
  }

  let verified: Awaited<ReturnType<PaymentProvider["verify"]>>;
  try {
    verified = await deps.provider.verify(parsed.providerTransactionId ?? parsed.reference, parsed.reference);
  } catch (e) {
    if (e instanceof WebhookAuthError) return json({ ok: false, error: "Non autorisé." }, 401);
    return json({ ok: false, error: "Vérification fournisseur impossible." }, 502);
  }
  // Le statut annoncé par la requête est ignoré ; seul le statut vérifié compte.
  if (verified.status === "pending") return json({ ok: true, status: "pending", note: "Transaction encore en cours." });

  const { data, error } = await deps.db.rpc("process_payment_webhook", {
    p_provider_reference: parsed.reference,
    p_status: verified.status,
    p_provider_response: { source: "webhook", verified: true, provider: deps.provider.name },
  });
  if (error) return json({ ok: false, error: "Erreur serveur." }, 500);
  if (!data?.ok) return json({ ok: false, error: data?.error ?? "Traitement refusé." }, data?.error === "payment_not_found" ? 404 : 400);
  return json({ ok: true, status: data.status, already_processed: !!data.already_processed });
}

/**
 * Confirmation simulée (développement uniquement). Refusée en production, protégée par un
 * secret serveur : l'application mobile ne connaît pas ce secret et ne peut donc pas l'appeler.
 */
export async function handleMockConfirm(
  req: Request,
  deps: { db: Db; env: { get(k: string): string | undefined } },
): Promise<Response> {
  if (req.method !== "POST") return json({ ok: false, error: "Méthode non autorisée." }, 405);
  if (deps.env.get("APP_ENV") === "production") return json({ ok: false, error: "Indisponible en production." }, 403);
  const secret = deps.env.get("MOCK_CONFIRM_SECRET") ?? "";
  const given = req.headers.get("x-mock-secret") ?? "";
  if (!secret || secret.length < 16 || !timingSafeEqual(given, secret)) return json({ ok: false, error: "Non autorisé." }, 401);

  let body: { provider_reference?: string; outcome?: PaymentOutcome };
  try { body = await req.json(); } catch { return json({ ok: false, error: "Corps JSON invalide." }, 400); }
  const outcome = body.outcome;
  if (!body.provider_reference || !outcome || !["succeeded", "failed", "cancelled"].includes(outcome)) {
    return json({ ok: false, error: "provider_reference et outcome (succeeded|failed|cancelled) requis." }, 400);
  }
  const { data, error } = await deps.db.rpc("process_payment_webhook", {
    p_provider_reference: body.provider_reference,
    p_status: outcome,
    p_provider_response: { source: "mock-confirm-payment" },
  });
  if (error) return json({ ok: false, error: "Erreur serveur." }, 500);
  return json(data, data?.ok ? 200 : 404);
}

/** Tâche planifiée (sans pg_cron) : expire abonnements et paiements bloqués. */
export async function handleExpire(req: Request, deps: { db: Db; env: { get(k: string): string | undefined } }): Promise<Response> {
  const secret = deps.env.get("CRON_SECRET") ?? "";
  const given = req.headers.get("x-cron-secret") ?? "";
  if (!secret || secret.length < 16 || !timingSafeEqual(given, secret)) return json({ ok: false, error: "Non autorisé." }, 401);
  const a = await deps.db.rpc("expire_overdue_subscriptions", {});
  const b = await deps.db.rpc("expire_stale_payments", {});
  if (a.error || b.error) return json({ ok: false, error: "Erreur serveur." }, 500);
  return json({ ok: true, expired_subscriptions: a.data, cancelled_payments: b.data });
}
