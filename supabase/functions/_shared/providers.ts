// Abstraction des opérateurs de paiement. Le webhook ne fait JAMAIS confiance au statut
// annoncé dans la requête : il appelle verify() auprès du fournisseur avant de créditer.

export type PaymentOutcome = "succeeded" | "failed" | "cancelled" | "pending";

export interface InitiateInput {
  reference: string;
  amountXaf: number;
  phone: string; // forme canonique 2376XXXXXXXX
  operator: "mtn_momo" | "orange_money" | "mock";
  description: string;
  notifyUrl?: string;
}
export interface InitiateResult {
  ok: boolean;
  providerTransactionId?: string;
  paymentUrl?: string;
  error?: string;
}
export interface ParsedWebhook {
  /** Référence interne Creators Pay, utilisée pour appliquer le paiement en base. */
  reference: string;
  /** Référence CamPay à vérifier côté serveur (différente de external_reference). */
  providerTransactionId?: string;
  claimedStatus?: PaymentOutcome;
}

export interface PaymentProvider {
  readonly name: string;
  initiate(input: InitiateInput): Promise<InitiateResult>;
  /** Interroge le fournisseur (source de vérité) sur l'état réel d'une transaction. */
  verify(reference: string, expectedExternalReference?: string): Promise<{ status: PaymentOutcome; raw?: unknown }>;
  /** Contrôle l'authenticité de la requête (signature / secret) et extrait la référence. */
  parseWebhook(headers: Headers, rawBody: string): Promise<ParsedWebhook>;
}

export class WebhookAuthError extends Error {}

export function timingSafeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let diff = 0;
  for (let i = 0; i < ea.length; i++) diff |= ea[i] ^ eb[i];
  return diff === 0;
}

async function hmacHex(secret: string, message: string, algo = "SHA-256"): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: algo },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export { hmacHex };

/**
 * MockProvider : aucun appel réseau. L'état d'une transaction est simulé par un registre
 * en mémoire (tests) ou, en vrai, lu dans la table payments par le handler de confirmation.
 */
export class MockProvider implements PaymentProvider {
  readonly name = "mock";
  readonly outcomes = new Map<string, PaymentOutcome>();
  constructor(private readonly webhookSecret: string) {}

  initiate(input: InitiateInput): Promise<InitiateResult> {
    this.outcomes.set(input.reference, "pending");
    return Promise.resolve({ ok: true, providerTransactionId: `MOCK-${input.reference}` });
  }
  verify(reference: string) {
    return Promise.resolve({ status: this.outcomes.get(reference) ?? ("pending" as PaymentOutcome) });
  }
  parseWebhook(headers: Headers, rawBody: string): Promise<ParsedWebhook> {
    const given = headers.get("x-webhook-secret") ?? "";
    if (!this.webhookSecret || !timingSafeEqual(given, this.webhookSecret)) {
      throw new WebhookAuthError("Secret de webhook invalide.");
    }
    const body = JSON.parse(rawBody) as { reference?: string; status?: PaymentOutcome };
    if (!body.reference) throw new Error("Référence manquante.");
    return Promise.resolve({ reference: body.reference, claimedStatus: body.status });
  }
}

/**
 * Adaptateur CinetPay (sandbox ou production selon CINETPAY_BASE_URL).
 * Écrit d'après la documentation publique de l'API v2 ; NON testé contre le vrai
 * sandbox dans ce dépôt (aucun identifiant disponible). Voir docs/RECETTE.md.
 */
export class CinetPayProvider implements PaymentProvider {
  readonly name = "cinetpay";
  constructor(
    private readonly cfg: { apiKey: string; siteId: string; secretKey: string; baseUrl: string },
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async initiate(input: InitiateInput): Promise<InitiateResult> {
    const res = await this.fetcher(`${this.cfg.baseUrl}/v2/payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apikey: this.cfg.apiKey,
        site_id: this.cfg.siteId,
        transaction_id: input.reference,
        amount: input.amountXaf,
        currency: "XAF",
        description: input.description,
        notify_url: input.notifyUrl,
        channels: "MOBILE_MONEY",
        customer_phone_number: input.phone,
      }),
    });
    const json = await res.json().catch(() => ({})) as { code?: string; message?: string; data?: { payment_url?: string } };
    if (json.code !== "201") return { ok: false, error: json.message ?? "Échec d'initiation du paiement." };
    return { ok: true, paymentUrl: json.data?.payment_url, providerTransactionId: input.reference };
  }

  async verify(reference: string) {
    const res = await this.fetcher(`${this.cfg.baseUrl}/v2/payment/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apikey: this.cfg.apiKey, site_id: this.cfg.siteId, transaction_id: reference }),
    });
    const json = await res.json().catch(() => ({})) as { data?: { status?: string } };
    const s = (json.data?.status ?? "").toUpperCase();
    const status: PaymentOutcome = s === "ACCEPTED" ? "succeeded" : s === "REFUSED" ? "failed" : s === "CANCELED" ? "cancelled" : "pending";
    return { status, raw: json };
  }

  async parseWebhook(headers: Headers, rawBody: string): Promise<ParsedWebhook> {
    const token = headers.get("x-token") ?? "";
    const form = new URLSearchParams(rawBody);
    const fields = ["cpm_site_id", "cpm_trans_id", "cpm_trans_date", "cpm_amount", "cpm_currency", "signature",
      "payment_method", "cel_phone_num", "cpm_phone_prefixe", "cpm_language", "cpm_version", "cpm_payment_config",
      "cpm_page_action", "cpm_custom", "cpm_designation", "cpm_error_message"];
    const concat = fields.map((f) => form.get(f) ?? "").join("");
    const expected = await hmacHex(this.cfg.secretKey, concat, "SHA-256");
    if (!token || !timingSafeEqual(token, expected)) throw new WebhookAuthError("Signature CinetPay invalide.");
    const reference = form.get("cpm_trans_id");
    if (!reference) throw new Error("Référence manquante.");
    return { reference };
  }
}

/** CamPay Mobile Money : les identifiants restent dans les secrets Supabase. */
export class CampayProvider implements PaymentProvider {
  readonly name = "campay";
  private accessToken: string | null = null;
  private tokenExpiresAt = 0;

  constructor(
    private readonly cfg: { username: string; password: string; webhookKey: string; baseUrl: string },
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  private async token(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 30_000) return this.accessToken;
    const response = await this.fetcher(`${this.cfg.baseUrl}/api/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: this.cfg.username, password: this.cfg.password }),
    });
    const json = await response.json().catch(() => ({})) as { token?: string; expires_in?: number; message?: string };
    if (!response.ok || !json.token) throw new Error(json.message ?? "Authentification CamPay refusée.");
    this.accessToken = json.token;
    this.tokenExpiresAt = Date.now() + Math.max(json.expires_in ?? 300, 60) * 1000;
    return json.token;
  }

  async initiate(input: InitiateInput): Promise<InitiateResult> {
    try {
      const token = await this.token();
      const response = await this.fetcher(`${this.cfg.baseUrl}/api/collect/`, {
        method: "POST",
        headers: { Authorization: `Token ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: String(input.amountXaf),
          currency: "XAF",
          from: input.phone,
          description: input.description,
          external_reference: input.reference,
        }),
      });
      const json = await response.json().catch(() => ({})) as { reference?: string; message?: string };
      if (!response.ok || !json.reference) {
        return { ok: false, error: json.message ?? "CamPay n’a pas pu lancer le paiement." };
      }
      return { ok: true, providerTransactionId: json.reference };
    } catch {
      return { ok: false, error: "CamPay est temporairement indisponible. Réessaie dans un instant." };
    }
  }

  async verify(reference: string, expectedExternalReference?: string) {
    const token = await this.token();
    const response = await this.fetcher(`${this.cfg.baseUrl}/api/transaction/${encodeURIComponent(reference)}/`, {
      headers: { Authorization: `Token ${token}` },
    });
    const json = await response.json().catch(() => ({})) as {
      status?: string; external_reference?: string; amount?: string | number; currency?: string;
    };
    if (!response.ok) throw new Error("Vérification du paiement CamPay impossible.");

    // Une référence signée mais liée à une autre commande ne doit jamais créditer ce paiement.
    if (expectedExternalReference && json.external_reference !== expectedExternalReference) {
      throw new WebhookAuthError("La transaction CamPay ne correspond pas à la commande.");
    }
    const status = (json.status ?? "").toUpperCase();
    const outcome: PaymentOutcome = status === "SUCCESSFUL" ? "succeeded"
      : status === "FAILED" ? "failed"
      : status === "CANCELLED" || status === "CANCELED" ? "cancelled"
      : "pending";
    return { status: outcome, raw: json };
  }

  async parseWebhook(_headers: Headers, rawBody: string): Promise<ParsedWebhook> {
    let fields: Record<string, unknown>;
    try {
      fields = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      fields = Object.fromEntries(new URLSearchParams(rawBody));
    }
    const signature = typeof fields.signature === "string" ? fields.signature : "";
    const providerTransactionId = typeof fields.reference === "string" ? fields.reference : "";
    const externalReference = typeof fields.external_reference === "string" ? fields.external_reference : "";
    if (!this.cfg.webhookKey || !await verifyCampayJwt(signature, this.cfg.webhookKey)) {
      throw new WebhookAuthError("Signature CamPay invalide.");
    }
    if (!providerTransactionId || !externalReference) throw new Error("Référence CamPay manquante.");
    return { reference: externalReference, providerTransactionId };
  }
}

async function verifyCampayJwt(jwt: string, key: string): Promise<boolean> {
  const parts = jwt.split(".");
  if (parts.length !== 3) return false;
  try {
    const decodeBase64Url = (value: string) => {
      const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
      return atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    };
    const header = JSON.parse(decodeBase64Url(parts[0])) as { alg?: string };
    if (header.alg !== "HS256") return false;
    const cryptoKey = await crypto.subtle.importKey(
      "raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["verify"],
    );
    const signature = Uint8Array.from(decodeBase64Url(parts[2]), (char) => char.charCodeAt(0));
    return await crypto.subtle.verify("HMAC", cryptoKey, signature, new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  } catch {
    return false;
  }
}

export interface ProviderEnv {
  get(key: string): string | undefined;
}

export function selectProvider(env: ProviderEnv, fetcher: typeof fetch = fetch): PaymentProvider {
  const choice = (env.get("PAYMENT_PROVIDER") ?? "mock").toLowerCase();
  const production = env.get("APP_ENV") === "production";
  if (choice === "mock") {
    if (production) throw new Error("PAYMENT_PROVIDER=mock est interdit en production.");
    return new MockProvider(env.get("MOCK_WEBHOOK_SECRET") ?? "");
  }
  if (choice === "cinetpay") {
    const apiKey = env.get("CINETPAY_API_KEY"), siteId = env.get("CINETPAY_SITE_ID"), secretKey = env.get("CINETPAY_SECRET_KEY");
    if (!apiKey || !siteId || !secretKey) throw new Error("Configuration CinetPay incomplète.");
    return new CinetPayProvider({ apiKey, siteId, secretKey, baseUrl: env.get("CINETPAY_BASE_URL") ?? "https://api-checkout.cinetpay.com" }, fetcher);
  }
  if (choice === "campay") {
    const username = env.get("CAMPAY_USERNAME"), password = env.get("CAMPAY_PASSWORD"), webhookKey = env.get("CAMPAY_WEBHOOK_KEY");
    if (!username || !password || !webhookKey) throw new Error("Configuration CamPay incomplète.");
    return new CampayProvider({
      username,
      password,
      webhookKey,
      baseUrl: (env.get("CAMPAY_BASE_URL") ?? "https://demo.campay.net").replace(/\/$/, ""),
    }, fetcher);
  }
  throw new Error(`Fournisseur de paiement inconnu : ${choice}`);
}
