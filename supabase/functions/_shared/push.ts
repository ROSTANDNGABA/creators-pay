// Envoi des notifications push à partir d'un INSERT dans public.notifications.
// Le webhook Supabase et la vérification des reçus Expo partagent la même fonction :
// - x-webhook-secret  : payload Database Webhook (INSERT notifications)
// - x-cron-secret     : vérification périodique des reçus (body {"kind":"receipt-check"})
//
// Aucun secret Expo n'est requis par défaut : l'API Push de l'équipe Expo est publique.
// Si la sécurité push est activée dans le dashboard Expo, renseigner EXPO_ACCESS_TOKEN.

import { CORS } from "./handlers.ts";
import { timingSafeEqual } from "./providers.ts";

const PUSH_URL = "https://exp.host/--/api/v2/push/send";
const RECEIPTS_URL = "https://exp.host/--/api/v2/push/getReceipts";
const TOKEN_PATTERN = /^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/;
const MAX_BATCH = 100;
const MAX_RECEIPTS = 1000;
const MAX_BODY_CHARS = 512;
const RECEIPT_DELAY_MS = 15 * 60 * 1000;

const PUSH_CORS = {
  ...CORS,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-secret, x-cron-secret",
};

export interface PushEnv {
  get(key: string): string | undefined;
}

/** Marqueur écrit dans notifications.data : idempotence + suivi des reçus. */
export interface PushMarker {
  sentAt: string;
  tickets: Record<string, string>; // id de ticket Expo -> token Expo
  checkedAt?: string;
  failed?: number;
}

export interface PendingTicket {
  notificationId: string;
  marker: PushMarker;
}

export interface PushDb {
  listTokens(userId: string): Promise<string[]>;
  deleteTokens(tokens: string[]): Promise<void>;
  markSent(notificationId: string, marker: PushMarker): Promise<void>;
  listPendingTickets(limit: number): Promise<PendingTicket[]>;
  markReceiptsChecked(notificationId: string, at: string): Promise<void>;
}

interface Ticket {
  status?: string;
  id?: string;
  details?: { error?: string };
}

interface NotificationRecord {
  id?: unknown;
  user_id?: unknown;
  title?: unknown;
  message?: unknown;
  type?: unknown;
  data?: unknown;
}

interface WebhookPayload {
  type?: unknown;
  table?: unknown;
  schema?: unknown;
  record?: NotificationRecord;
}

type Fetcher = typeof fetch;
type Sleep = (ms: number) => Promise<void>;

function pushJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...PUSH_CORS, "Content-Type": "application/json" },
  });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPushToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

function truncate(value: string, max: number): string {
  const chars = Array.from(value);
  return chars.length <= max ? value : `${chars.slice(0, max - 1).join("")}…`;
}

/** Lit le marqueur laissé par un envoi précédent, sans faire confiance à sa forme. */
export function readPushMarker(value: unknown): PushMarker | null {
  if (!isObject(value) || typeof value.__cp_push_sent_at !== "string") return null;
  const tickets: Record<string, string> = {};
  if (isObject(value.__cp_push_tickets)) {
    for (const [id, token] of Object.entries(value.__cp_push_tickets)) {
      if (isPushToken(token)) tickets[id] = token;
    }
  }
  return {
    sentAt: value.__cp_push_sent_at,
    tickets,
    checkedAt: typeof value.__cp_push_checked_at === "string" ? value.__cp_push_checked_at : undefined,
    failed: typeof value.__cp_push_failed === "number" ? value.__cp_push_failed : undefined,
  };
}

function secretIsValid(provided: string | null, configured: string | undefined): boolean {
  const secret = configured ?? "";
  return secret.length >= 16 && !!provided && timingSafeEqual(provided, secret);
}

function expoHeaders(env: PushEnv): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  const token = env.get("EXPO_ACCESS_TOKEN");
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** 429 et 5xx : exponentiel ; 4xx invalide : on ne rejoue pas un payload erroné. */
async function postJson(
  url: string,
  body: unknown,
  fetcher: Fetcher,
  headers: Record<string, string>,
  sleep: Sleep,
  attempt = 0,
): Promise<Response> {
  const response = await fetcher(url, { method: "POST", headers, body: JSON.stringify(body) });
  if ((response.status === 429 || response.status >= 500) && attempt < 2) {
    await sleep(1000 * 2 ** attempt);
    return postJson(url, body, fetcher, headers, sleep, attempt + 1);
  }
  if (!response.ok) throw new Error(`Expo Push a répondu ${response.status}.`);
  return response;
}

export async function handleSendPush(
  req: Request,
  deps: { db: PushDb; env: PushEnv; fetcher?: Fetcher; sleep?: Sleep },
): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: PUSH_CORS });
  if (req.method !== "POST") return pushJson({ ok: false, error: "Méthode non autorisée." }, 405);
  if (req.headers.get("x-cron-secret")) return handleReceiptCheck(req, deps);
  return handleNotificationInsert(req, deps);
}

async function handleNotificationInsert(
  req: Request,
  deps: { db: PushDb; env: PushEnv; fetcher?: Fetcher; sleep?: Sleep },
): Promise<Response> {
  const provided = req.headers.get("x-webhook-secret");
  if (!secretIsValid(provided, deps.env.get("PUSH_WEBHOOK_SECRET"))) {
    return pushJson({ ok: false, error: "Non autorisé." }, 401);
  }

  let payload: WebhookPayload;
  try {
    payload = await req.json() as WebhookPayload;
  } catch {
    return pushJson({ ok: false, error: "Corps JSON invalide." }, 400);
  }
  if (payload.type !== "INSERT" || payload.table !== "notifications" || payload.schema !== "public") {
    return pushJson({ ok: true, ignored: true, reason: "événement non concerné" }, 200);
  }

  const record = payload.record;
  if (
    !record || typeof record.id !== "string" || typeof record.user_id !== "string" ||
    typeof record.title !== "string" || typeof record.message !== "string"
  ) {
    return pushJson({ ok: false, error: "Enregistrement de notification invalide." }, 400);
  }
  if (readPushMarker(record.data)) {
    return pushJson({ ok: true, ignored: true, reason: "déjà envoyée" }, 200);
  }

  let tokens: string[];
  try {
    tokens = (await deps.db.listTokens(record.user_id)).filter(isPushToken);
  } catch {
    return pushJson({ ok: false, error: "Lecture des jetons impossible." }, 502);
  }

  const fetcher = deps.fetcher ?? fetch;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const headers = expoHeaders(deps.env);
  const messages = tokens.map((token) => ({
    to: token,
    title: truncate(record.title as string, 150),
    body: truncate(record.message as string, MAX_BODY_CHARS),
    data: {
      notificationId: record.id,
      type: typeof record.type === "string" ? record.type : "",
    },
  }));

  const tickets: Record<string, string> = {};
  const invalidTokens: string[] = [];
  let failed = 0;
  for (let offset = 0; offset < messages.length; offset += MAX_BATCH) {
    const batch = messages.slice(offset, offset + MAX_BATCH);
    try {
      const response = await postJson(PUSH_URL, batch, fetcher, headers, sleep);
      const result = await response.json().catch(() => ({})) as { data?: Ticket[]; errors?: unknown[] };
      if (!Array.isArray(result.data) || result.data.length !== batch.length || result.errors?.length) {
        failed += batch.length;
        continue;
      }
      result.data.forEach((ticket, index) => {
        const token = batch[index].to as string;
        if (ticket.status === "ok" && typeof ticket.id === "string") {
          tickets[ticket.id] = token;
        } else {
          failed++;
          if (ticket.details?.error === "DeviceNotRegistered") invalidTokens.push(token);
        }
      });
    } catch {
      failed += batch.length;
    }
  }

  if (invalidTokens.length) {
    try { await deps.db.deleteTokens(invalidTokens); } catch { /* meilleur effort */ }
  }

  const sentAt = new Date().toISOString();
  try {
    await deps.db.markSent(record.id as string, { sentAt, tickets, failed });
  } catch {
    return pushJson({ ok: false, error: "Marquage de l'envoi impossible." }, 500);
  }
  return pushJson({ ok: true, tokens: tokens.length, sent: Object.keys(tickets).length, failed }, 200);
}

/** Appelé par une tâche planifiée toutes les 15 minutes (x-cron-secret). */
async function handleReceiptCheck(
  req: Request,
  deps: { db: PushDb; env: PushEnv; fetcher?: Fetcher; sleep?: Sleep },
): Promise<Response> {
  const provided = req.headers.get("x-cron-secret");
  if (!secretIsValid(provided, deps.env.get("CRON_SECRET"))) {
    return pushJson({ ok: false, error: "Non autorisé." }, 401);
  }

  let pending: PendingTicket[];
  try {
    pending = await deps.db.listPendingTickets(MAX_BATCH);
  } catch {
    return pushJson({ ok: false, error: "Lecture des tickets impossible." }, 502);
  }

  const fetcher = deps.fetcher ?? fetch;
  const headers = expoHeaders(deps.env);
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const invalidTokens: string[] = [];
  let checked = 0;
  let failures = 0;

  for (const item of pending) {
    const ids = Object.keys(item.marker.tickets).slice(0, MAX_RECEIPTS);
    try {
      if (ids.length) {
        const response = await postJson(RECEIPTS_URL, { ids }, fetcher, headers, sleep);
        const result = await response.json().catch(() => ({})) as {
          data?: Record<string, Ticket>;
          errors?: unknown[];
        };
        if (result.errors?.length) throw new Error("Erreur globale getReceipts.");
        for (const [id, receipt] of Object.entries(result.data ?? {})) {
          if (receipt?.details?.error === "DeviceNotRegistered") {
            const token = item.marker.tickets[id];
            if (token) invalidTokens.push(token);
          }
        }
      }
      await deps.db.markReceiptsChecked(item.notificationId, new Date().toISOString());
      checked++;
    } catch {
      failures++;
    }
  }

  if (invalidTokens.length) {
    try { await deps.db.deleteTokens(invalidTokens); } catch { /* meilleur effort */ }
  }
  return pushJson({ ok: true, checked, failures, invalidTokens: invalidTokens.length }, 200);
}
