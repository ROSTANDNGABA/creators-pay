import { handleInitiate } from "../_shared/handlers.ts";
import { selectProvider } from "../_shared/providers.ts";
import { serviceDb } from "../_shared/supabase.ts";

Deno.serve((req) =>
  handleInitiate(req, {
    db: serviceDb(),
    provider: selectProvider(Deno.env),
    notifyUrl: Deno.env.get("PAYMENT_NOTIFY_URL") ?? undefined,
  })
);
