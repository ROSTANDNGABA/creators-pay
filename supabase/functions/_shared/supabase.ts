import { createClient } from "npm:@supabase/supabase-js@2";
import type { Db } from "./handlers.ts";

// Le service_role n'existe QUE dans les Edge Functions (variable injectée par Supabase).
export function serviceDb(): Db {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(url, key, { auth: { persistSession: false } });
  return {
    rpc: (fn, args) => admin.rpc(fn, args) as any,
    userIdFromToken: async (token) => {
      const { data, error } = await admin.auth.getUser(token);
      return error ? null : data.user?.id ?? null;
    },
  };
}
