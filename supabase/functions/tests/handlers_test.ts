// Pas d'import réseau : les tests restent exécutables hors ligne.
function assertEquals(actual: unknown, expected: unknown): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Attendu ${JSON.stringify(expected)}, obtenu ${JSON.stringify(actual)}`);
  }
}
import { type Db, handleExpire, handleInitiate, handleMockConfirm, handleWebhook } from "../_shared/handlers.ts";
import { CampayProvider, CinetPayProvider, hmacHex, MockProvider, selectProvider } from "../_shared/providers.ts";

type Call = { fn: string; args: Record<string, unknown> };

/** Faux client base : reproduit l'idempotence du SQL (déjà testée en SQL) pour tester l'enveloppe HTTP. */
function fakeDb(opts: { createResult?: any; payments?: Map<string, string> } = {}) {
  const calls: Call[] = [];
  const payments = opts.payments ?? new Map<string, string>([["CP-1", "pending"]]);
  const db: Db = {
    userIdFromToken: (t) => Promise.resolve(t === "good-token" ? "user-1" : null),
    rpc: (fn, args) => {
      calls.push({ fn, args });
      if (fn === "create_pending_payment") {
        return Promise.resolve({
          data: opts.createResult ?? { ok: true, reused: false, payment_id: "p1", provider_reference: "CP-1", amount_xaf: 5000, status: "pending" },
          error: null,
        });
      }
      if (fn === "process_payment_webhook") {
        const ref = args.p_provider_reference as string;
        const cur = payments.get(ref);
        if (!cur) return Promise.resolve({ data: { ok: false, error: "payment_not_found" }, error: null });
        if (cur !== "pending") return Promise.resolve({ data: { ok: true, already_processed: true, status: cur }, error: null });
        payments.set(ref, args.p_status as string);
        return Promise.resolve({ data: { ok: true, status: args.p_status }, error: null });
      }
      return Promise.resolve({ data: 0, error: null });
    },
  };
  return { db, calls, payments };
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://x", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

const env = (o: Record<string, string>) => ({ get: (k: string) => o[k] });

function base64url(value: string | Uint8Array): string {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function campayJwt(secret: string, payload: Record<string, unknown>): Promise<string> {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64url(JSON.stringify(payload));
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${body}`)),
  );
  return `${header}.${body}.${base64url(signature)}`;
}

// ---------- initiate-payment ----------
Deno.test("initiate : sans jeton => 401", async () => {
  const { db } = fakeDb();
  const r = await handleInitiate(post({ offer_id: "o", phone: "677123456", operator: "mtn_momo" }), { db, provider: new MockProvider("s") });
  assertEquals(r.status, 401);
});

Deno.test("initiate : succès, paiement pending, aucun montant lu du client", async () => {
  const { db, calls } = fakeDb();
  const r = await handleInitiate(
    post({ offer_id: "o", phone: "677123456", operator: "mtn_momo", amount_xaf: 1 }, { authorization: "Bearer good-token" }),
    { db, provider: new MockProvider("s") },
  );
  assertEquals(r.status, 200);
  const j = await r.json();
  assertEquals(j.status, "pending");
  assertEquals(j.amount_xaf, 5000);
  assertEquals(j.provider_transaction_id, "MOCK-CP-1");
  assertEquals("amount_xaf" in calls[0].args, false);
  assertEquals(calls[0].args.p_user_id, "user-1");
});

Deno.test("initiate : offre inactive => 400 avec code", async () => {
  const { db } = fakeDb({ createResult: { ok: false, code: "offer_unavailable", error: "Offre introuvable ou inactive." } });
  const r = await handleInitiate(post({ offer_id: "o", phone: "677123456", operator: "mtn_momo" }, { authorization: "Bearer good-token" }), { db, provider: new MockProvider("s") });
  assertEquals(r.status, 400);
  assertEquals((await r.json()).code, "offer_unavailable");
});

Deno.test("initiate : limite de tentatives => 429", async () => {
  const { db } = fakeDb({ createResult: { ok: false, code: "rate_limited", error: "Trop de tentatives." } });
  const r = await handleInitiate(post({ offer_id: "o", phone: "677123456", operator: "mtn_momo" }, { authorization: "Bearer good-token" }), { db, provider: new MockProvider("s") });
  assertEquals(r.status, 429);
});

Deno.test("initiate : opérateur inconnu => 400", async () => {
  const { db } = fakeDb();
  const r = await handleInitiate(post({ offer_id: "o", phone: "677123456", operator: "paypal" }, { authorization: "Bearer good-token" }), { db, provider: new MockProvider("s") });
  assertEquals(r.status, 400);
});

Deno.test("initiate : échec du fournisseur => paiement marqué failed, 502", async () => {
  const { db, calls } = fakeDb();
  const provider = new MockProvider("s");
  provider.initiate = () => Promise.resolve({ ok: false, error: "Opérateur indisponible" });
  const r = await handleInitiate(post({ offer_id: "o", phone: "677123456", operator: "mtn_momo" }, { authorization: "Bearer good-token" }), { db, provider });
  assertEquals(r.status, 502);
  assertEquals(calls.at(-1)?.args.p_status, "failed");
});

// ---------- payment-webhook ----------
Deno.test("webhook : secret invalide => 401, aucun appel RPC", async () => {
  const { db, calls } = fakeDb();
  const r = await handleWebhook(post({ reference: "CP-1", status: "succeeded" }, { "x-webhook-secret": "mauvais" }), { db, provider: new MockProvider("bon-secret-123456") });
  assertEquals(r.status, 401);
  assertEquals(calls.length, 0);
});

Deno.test("webhook : sans secret configuré => toujours refusé", async () => {
  const { db, calls } = fakeDb();
  const r = await handleWebhook(post({ reference: "CP-1", status: "succeeded" }), { db, provider: new MockProvider("") });
  assertEquals(r.status, 401);
  assertEquals(calls.length, 0);
});

Deno.test("webhook : le statut annoncé est ignoré, seul le statut vérifié compte", async () => {
  const { db, calls, payments } = fakeDb();
  const provider = new MockProvider("bon-secret-123456");
  provider.outcomes.set("CP-1", "failed"); // la vérité côté fournisseur
  const r = await handleWebhook(post({ reference: "CP-1", status: "succeeded" }, { "x-webhook-secret": "bon-secret-123456" }), { db, provider });
  assertEquals(r.status, 200);
  assertEquals(calls[0].args.p_status, "failed");
  assertEquals(payments.get("CP-1"), "failed");
});

Deno.test("webhook : transaction encore pending chez le fournisseur => rien n'est crédité", async () => {
  const { db, calls } = fakeDb();
  const provider = new MockProvider("bon-secret-123456");
  provider.outcomes.set("CP-1", "pending");
  const r = await handleWebhook(post({ reference: "CP-1", status: "succeeded" }, { "x-webhook-secret": "bon-secret-123456" }), { db, provider });
  assertEquals((await r.json()).status, "pending");
  assertEquals(calls.length, 0);
});

Deno.test("webhook : succès puis rejeu identique => second appel already_processed", async () => {
  const { db } = fakeDb();
  const provider = new MockProvider("bon-secret-123456");
  provider.outcomes.set("CP-1", "succeeded");
  const mk = () => post({ reference: "CP-1" }, { "x-webhook-secret": "bon-secret-123456" });
  const a = await (await handleWebhook(mk(), { db, provider })).json();
  const b = await (await handleWebhook(mk(), { db, provider })).json();
  assertEquals(a.already_processed, false);
  assertEquals(b.already_processed, true);
});

Deno.test("webhook : annulation", async () => {
  const { db, payments } = fakeDb();
  const provider = new MockProvider("bon-secret-123456");
  provider.outcomes.set("CP-1", "cancelled");
  await handleWebhook(post({ reference: "CP-1" }, { "x-webhook-secret": "bon-secret-123456" }), { db, provider });
  assertEquals(payments.get("CP-1"), "cancelled");
});

Deno.test("webhook : référence inconnue => 404", async () => {
  const { db } = fakeDb();
  const provider = new MockProvider("bon-secret-123456");
  provider.outcomes.set("CP-X", "succeeded");
  const r = await handleWebhook(post({ reference: "CP-X" }, { "x-webhook-secret": "bon-secret-123456" }), { db, provider });
  assertEquals(r.status, 404);
});

// ---------- CinetPay (fetch simulé) ----------
Deno.test("cinetpay : signature valide acceptée, invalide refusée", async () => {
  const cfg = { apiKey: "k", siteId: "s", secretKey: "secret-key", baseUrl: "https://sandbox.invalid" };
  const p = new CinetPayProvider(cfg);
  const fields = ["cpm_site_id", "cpm_trans_id", "cpm_trans_date", "cpm_amount", "cpm_currency", "signature", "payment_method", "cel_phone_num", "cpm_phone_prefixe", "cpm_language", "cpm_version", "cpm_payment_config", "cpm_page_action", "cpm_custom", "cpm_designation", "cpm_error_message"];
  const form = new URLSearchParams({ cpm_site_id: "s", cpm_trans_id: "CP-1", cpm_amount: "5000", cpm_currency: "XAF" });
  const token = await hmacHex("secret-key", fields.map((f) => form.get(f) ?? "").join(""));
  const ok = await p.parseWebhook(new Headers({ "x-token": token }), form.toString());
  assertEquals(ok.reference, "CP-1");
  let refused = false;
  try { await p.parseWebhook(new Headers({ "x-token": "00" }), form.toString()); } catch { refused = true; }
  assertEquals(refused, true);
});

Deno.test("cinetpay : verify traduit ACCEPTED / REFUSED / WAITING", async () => {
  const mk = (status: string) => new CinetPayProvider({ apiKey: "k", siteId: "s", secretKey: "x", baseUrl: "https://x.invalid" },
    () => Promise.resolve(new Response(JSON.stringify({ data: { status } }))));
  assertEquals((await mk("ACCEPTED").verify("r")).status, "succeeded");
  assertEquals((await mk("REFUSED").verify("r")).status, "failed");
  assertEquals((await mk("WAITING_FOR_CUSTOMER").verify("r")).status, "pending");
});

// ---------- CamPay (fetch simulé, signature JWT réelle) ----------
Deno.test("campay : signature JWT acceptée, falsifiée refusée", async () => {
  const p = new CampayProvider({ username: "u", password: "p", webhookKey: "webhook-key-123456", baseUrl: "https://demo.invalid" });
  const payload = { reference: "CAMPAY-1", external_reference: "CP-1" };
  const signature = await campayJwt("webhook-key-123456", payload);
  const json = JSON.stringify({ ...payload, signature });
  assertEquals(await p.parseWebhook(new Headers(), json), { reference: "CP-1", providerTransactionId: "CAMPAY-1" });
  let refused = false;
  try {
    await p.parseWebhook(new Headers(), JSON.stringify({ ...payload, signature: `${signature}x` }));
  } catch { refused = true; }
  assertEquals(refused, true);
});

Deno.test("campay : collect envoie la référence interne et restitue la référence CamPay", async () => {
  const calls: Array<{ url: string; body: string }> = [];
  const fetcher: typeof fetch = (url, init) => {
    const entry = { url: String(url), body: String(init?.body ?? "") };
    calls.push(entry);
    if (entry.url.endsWith("/api/token/")) {
      return Promise.resolve(new Response(JSON.stringify({ token: "cam-token", expires_in: 300 })));
    }
    if (entry.url.endsWith("/api/collect/")) {
      return Promise.resolve(new Response(JSON.stringify({ reference: "CAMPAY-1" })));
    }
    throw new Error(`URL inattendue : ${entry.url}`);
  };
  const p = new CampayProvider(
    { username: "u", password: "p", webhookKey: "k", baseUrl: "https://demo.invalid" }, fetcher,
  );
  const result = await p.initiate({
    reference: "CP-1", amountXaf: 5000, phone: "237677777777", operator: "mtn_momo",
    description: "Abonnement Creators Pay", notifyUrl: "https://example.invalid/payment-webhook",
  });
  assertEquals(result, { ok: true, providerTransactionId: "CAMPAY-1" });
  assertEquals(calls.length, 2);
  const collect = JSON.parse(calls[1].body);
  assertEquals(collect.external_reference, "CP-1");
  assertEquals(collect.from, "237677777777");
  assertEquals(collect.amount, "5000");
});

Deno.test("campay : verify exige SUCCESSFUL et la bonne référence externe", async () => {
  const cfg = { username: "u", password: "p", webhookKey: "k", baseUrl: "https://demo.invalid" };
  const fetcher = (status: string): typeof fetch => (url) =>
    Promise.resolve(String(url).endsWith("/api/token/")
      ? new Response(JSON.stringify({ token: "cam-token", expires_in: 300 }))
      : new Response(JSON.stringify({ status, external_reference: "CP-1" })));
  const ok = new CampayProvider(cfg, fetcher("SUCCESSFUL"));
  assertEquals((await ok.verify("CAMPAY-1", "CP-1")).status, "succeeded");
  let mismatch = false;
  try { await ok.verify("CAMPAY-1", "CP-2"); } catch { mismatch = true; }
  assertEquals(mismatch, true);
  const pending = new CampayProvider(cfg, fetcher("PENDING"));
  assertEquals((await pending.verify("CAMPAY-1", "CP-1")).status, "pending");
});

// ---------- mock-confirm-payment ----------
const SECRET = "un-secret-de-test-assez-long";
Deno.test("mock-confirm : refusé en production même avec le bon secret", async () => {
  const { db, calls } = fakeDb();
  const r = await handleMockConfirm(post({ provider_reference: "CP-1", outcome: "succeeded" }, { "x-mock-secret": SECRET }), { db, env: env({ APP_ENV: "production", MOCK_CONFIRM_SECRET: SECRET }) });
  assertEquals(r.status, 403);
  assertEquals(calls.length, 0);
});
Deno.test("mock-confirm : mauvais secret / secret absent => 401", async () => {
  const { db } = fakeDb();
  const a = await handleMockConfirm(post({ provider_reference: "CP-1", outcome: "succeeded" }, { "x-mock-secret": "non" }), { db, env: env({ MOCK_CONFIRM_SECRET: SECRET }) });
  const b = await handleMockConfirm(post({ provider_reference: "CP-1", outcome: "succeeded" }), { db, env: env({}) });
  assertEquals(a.status, 401);
  assertEquals(b.status, 401);
});
Deno.test("mock-confirm : succès en dev", async () => {
  const { db, payments } = fakeDb();
  const r = await handleMockConfirm(post({ provider_reference: "CP-1", outcome: "succeeded" }, { "x-mock-secret": SECRET }), { db, env: env({ APP_ENV: "development", MOCK_CONFIRM_SECRET: SECRET }) });
  assertEquals(r.status, 200);
  assertEquals(payments.get("CP-1"), "succeeded");
});
Deno.test("mock-confirm : issue invalide => 400", async () => {
  const { db } = fakeDb();
  const r = await handleMockConfirm(post({ provider_reference: "CP-1", outcome: "pending" }, { "x-mock-secret": SECRET }), { db, env: env({ MOCK_CONFIRM_SECRET: SECRET }) });
  assertEquals(r.status, 400);
});

// ---------- configuration ----------
Deno.test("selectProvider : mock interdit en production", () => {
  let threw = false;
  try { selectProvider(env({ APP_ENV: "production", PAYMENT_PROVIDER: "mock" })); } catch { threw = true; }
  assertEquals(threw, true);
});
Deno.test("selectProvider : cinetpay sans config => erreur ; avec config => ok", () => {
  let threw = false;
  try { selectProvider(env({ PAYMENT_PROVIDER: "cinetpay" })); } catch { threw = true; }
  assertEquals(threw, true);
  assertEquals(selectProvider(env({ PAYMENT_PROVIDER: "cinetpay", CINETPAY_API_KEY: "a", CINETPAY_SITE_ID: "b", CINETPAY_SECRET_KEY: "c" })).name, "cinetpay");
});

// ---------- expiration planifiée ----------
Deno.test("expire : secret requis, puis appelle les deux RPC", async () => {
  const { db, calls } = fakeDb();
  const no = await handleExpire(new Request("http://x", { method: "POST" }), { db, env: env({ CRON_SECRET: SECRET }) });
  assertEquals(no.status, 401);
  const ok = await handleExpire(new Request("http://x", { method: "POST", headers: { "x-cron-secret": SECRET } }), { db, env: env({ CRON_SECRET: SECRET }) });
  assertEquals(ok.status, 200);
  assertEquals(calls.map((c) => c.fn), ["expire_overdue_subscriptions", "expire_stale_payments"]);
});
