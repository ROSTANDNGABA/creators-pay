// Database Webhook `public.notifications` (INSERT) -> Expo Push Service.
// verify_jwt = false : authentification par x-webhook-secret / x-cron-secret.

import { createClient } from "npm:@supabase/supabase-js@2";
import { handleSendPush, readPushMarker, type PendingTicket, type PushDb, type PushMarker } from "../_shared/push.ts";

// Le client supabase-js est générique ; le schéma public reste validé par SQL/RLS.
type Admin = any;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function patchNotificationData(
  admin: Admin,
  notificationId: string,
  patch: (current: Record<string, unknown>) => Record<string, unknown>,
): Promise<void> {
  const { data, error } = await admin.from("notifications").select("data").eq("id", notificationId).single();
  if (error) throw new Error(error.message);
  const { error: updateError } = await admin.from("notifications")
    .update({ data: patch(isObject(data?.data) ? data.data : {}) })
    .eq("id", notificationId);
  if (updateError) throw new Error(updateError.message);
}

function makePushDb(admin: Admin): PushDb {
  return {
    async listTokens(userId: string) {
      const { data, error } = await admin.from("push_tokens").select("token").eq("user_id", userId);
      if (error) throw new Error(error.message);
      return (data ?? []).map((row: any) => String(row.token));
    },

    async deleteTokens(tokens: string[]) {
      if (!tokens.length) return;
      const { error } = await admin.from("push_tokens").delete().in("token", tokens);
      if (error) throw new Error(error.message);
    },

    async markSent(notificationId: string, marker: PushMarker) {
      await patchNotificationData(admin, notificationId, (current) => ({
        ...current,
        __cp_push_sent_at: marker.sentAt,
        __cp_push_tickets: marker.tickets,
        __cp_push_failed: marker.failed,
      }));
    },

    async listPendingTickets(limit: number): Promise<PendingTicket[]> {
      const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { data, error } = await admin.from("notifications")
        .select("id, data")
        .not("data->>__cp_push_sent_at", "is", null)
        .is("data->>__cp_push_checked_at", null)
        .lt("created_at", cutoff)
        .order("created_at", { ascending: true })
        .limit(limit);
      if (error) throw new Error(error.message);

      const pending: PendingTicket[] = [];
      for (const row of (data ?? []) as any[]) {
        const marker = readPushMarker(row.data);
        if (marker && !marker.checkedAt && Object.keys(marker.tickets).length) {
          pending.push({ notificationId: String(row.id), marker });
        }
      }
      return pending;
    },

    async markReceiptsChecked(notificationId: string, at: string) {
      await patchNotificationData(admin, notificationId, (current) => ({
        ...current,
        __cp_push_checked_at: at,
      }));
    },
  };
}

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

Deno.serve((req: Request) => handleSendPush(req, { db: makePushDb(admin), env: Deno.env }));
