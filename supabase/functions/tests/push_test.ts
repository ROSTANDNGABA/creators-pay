// Push serveur : tout est simulé (base + Expo), aucun appel réseau.
function assertEquals(actual: unknown, expected: unknown): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Attendu ${JSON.stringify(expected)}, obtenu ${JSON.stringify(actual)}`);
  }
}

import { handleSendPush, readPushMarker, type PendingTicket, type PushDb, type PushMarker } from "../_shared/push.ts";

const SECRET = "push-webhook-secret-123456";
const CRON = "cron-secret-123456";
const token = (n: number) => `ExponentPushToken[token${n}]`;

function fakeDb(opts: { tokens?: string[]; pending?: PendingTicket[] } = {}) {
  const deleted: string[] = [];
  const sent: Array<{ id: string; marker: PushMarker }> = [];
  const checked: Array<{ id: string; at: string }> = [];
  let lists = 0;
  const db: PushDb = {
    listTokens: () => { lists++; return Promise.resolve(opts.tokens ?? []); },
    deleteTokens: (tokens) => { deleted.push(...tokens); return Promise.resolve(); },
    markSent: (id, marker) => { sent.push({ id, marker }); return Promise.resolve(); },
    listPendingTickets: () => Promise.resolve(opts.pending ?? []),
    markReceiptsChecked: (id, at) => { checked.push({ id, at }); return Promise.resolve(); },
  };
  return { db, deleted, sent, checked, get lists() { return lists; } };
}

const notification = (overrides: Record<string, unknown> = {}) => ({
  type: "INSERT",
  schema: "public",
  table: "notifications",
  record: {
    id: "notif-1",
    user_id: "user-1",
    title: "Abonnement activé",
    message: "Votre accès est actif.",
    type: "payment_succeeded",
    data: null,
    ...overrides,
  },
});

const post = (body: unknown, headers: Record<string, string>) =>
  new Request("http://local/functions/v1/send-push", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

const env = (o: Record<string, string>) => ({ get: (k: string) => o[k] });

Deno.test("push : secret invalide => 401 et aucun accès base", async () => {
  const { db, lists } = fakeDb({ tokens: [token(1)] });
  const r = await handleSendPush(post(notification(), { "x-webhook-secret": "mauvais" }), {
    db,
    env: env({ PUSH_WEBHOOK_SECRET: SECRET }),
  });
  assertEquals(r.status, 401);
  assertEquals(lists, 0);
});

Deno.test("push : événement non-notification ignoré", async () => {
  const { db, lists } = fakeDb();
  const r = await handleSendPush(post({ ...notification(), table: "profiles" }, { "x-webhook-secret": SECRET }), {
    db,
    env: env({ PUSH_WEBHOOK_SECRET: SECRET }),
  });
  assertEquals((await r.json()).ignored, true);
  assertEquals(lists, 0);
});

Deno.test("push : lots de 100, tickets conservés et jeton invalide supprimé", async () => {
  const tokens = Array.from({ length: 101 }, (_, i) => token(i));
  const invalid = tokens[0];
  const { db, deleted, sent } = fakeDb({ tokens });
  const batches: unknown[][] = [];
  const fetcher: typeof fetch = (_url, init) => {
    const body = JSON.parse(String(init?.body)) as Array<{ to: string }>;
    batches.push(body);
    const data = body.map((message, index) =>
      message.to === invalid
        ? { status: "error", details: { error: "DeviceNotRegistered" } }
        : { status: "ok", id: `ticket-${batches.length}-${index}` }
    );
    return Promise.resolve(new Response(JSON.stringify({ data })));
  };

  const r = await handleSendPush(post(notification(), { "x-webhook-secret": SECRET }), {
    db,
    env: env({ PUSH_WEBHOOK_SECRET: SECRET }),
    fetcher,
  });
  assertEquals(r.status, 200);
  assertEquals(batches.map((b) => b.length), [100, 1]);
  assertEquals(deleted, [invalid]);
  assertEquals(Object.keys(sent[0].marker.tickets).length, 100);
  assertEquals(sent[0].marker.failed, 1);
  assertEquals((await r.json()).sent, 100);
});

Deno.test("push : rejeu d'un même INSERT ne renvoie rien", async () => {
  const { db, lists } = fakeDb({ tokens: [token(1)] });
  const payload = notification({
    data: {
      __cp_push_sent_at: new Date().toISOString(),
      __cp_push_tickets: { "ticket-1": token(1) },
    },
  });
  const r = await handleSendPush(post(payload, { "x-webhook-secret": SECRET }), {
    db,
    env: env({ PUSH_WEBHOOK_SECRET: SECRET }),
  });
  assertEquals((await r.json()).ignored, true);
  assertEquals(lists, 0);
});

Deno.test("push : 429 puis succès (retry avec backoff)", async () => {
  const { db, sent } = fakeDb({ tokens: [token(1)] });
  let calls = 0;
  const sleeps: number[] = [];
  const fetcher: typeof fetch = () => {
    calls++;
    return Promise.resolve(calls === 1
      ? new Response("trop de requêtes", { status: 429 })
      : new Response(JSON.stringify({ data: [{ status: "ok", id: "ticket-1" }] })));
  };
  const r = await handleSendPush(post(notification(), { "x-webhook-secret": SECRET }), {
    db,
    env: env({ PUSH_WEBHOOK_SECRET: SECRET }),
    fetcher,
    sleep: (ms) => { sleeps.push(ms); return Promise.resolve(); },
  });
  assertEquals((await r.json()).sent, 1);
  assertEquals(calls, 2);
  assertEquals(sleeps, [1000]);
  assertEquals(Object.keys(sent[0].marker.tickets), ["ticket-1"]);
});

Deno.test("push : vérification des reçus supprime les appareils désabonnés", async () => {
  const marker: PushMarker = {
    sentAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    tickets: { "ticket-1": token(1), "ticket-2": token(2) },
  };
  const { db, deleted, checked } = fakeDb({ pending: [{ notificationId: "notif-1", marker }] });
  const fetcher: typeof fetch = (_url, init) => {
    const body = JSON.parse(String(init?.body)) as { ids: string[] };
    assertEquals(body.ids, ["ticket-1", "ticket-2"]);
    return Promise.resolve(new Response(JSON.stringify({
      data: {
        "ticket-1": { status: "ok" },
        "ticket-2": { status: "error", details: { error: "DeviceNotRegistered" } },
      },
    })));
  };
  const r = await handleSendPush(post({ kind: "receipt-check" }, { "x-cron-secret": CRON }), {
    db,
    env: env({ CRON_SECRET: CRON }),
    fetcher,
  });
  assertEquals((await r.json()).invalidTokens, 1);
  assertEquals(deleted, [token(2)]);
  assertEquals(checked.length, 1);
});

Deno.test("push : contrôle des reçus refusé sans secret cron", async () => {
  const { db } = fakeDb();
  const r = await handleSendPush(post({ kind: "receipt-check" }, { "x-cron-secret": "non" }), {
    db,
    env: env({ CRON_SECRET: CRON }),
  });
  assertEquals(r.status, 401);
});

Deno.test("push : marqueur lu uniquement si l'envoi a été tracé", () => {
  assertEquals(readPushMarker(null), null);
  assertEquals(readPushMarker({ __cp_push_tickets: { a: token(1) } }), null);
  assertEquals(readPushMarker({ __cp_push_sent_at: "2026-01-01", __cp_push_tickets: { a: token(1) } }), {
    sentAt: "2026-01-01",
    tickets: { a: token(1) },
    checkedAt: undefined,
    failed: undefined,
  });
});
