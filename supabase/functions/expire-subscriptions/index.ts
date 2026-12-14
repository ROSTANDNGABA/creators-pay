import { handleExpire } from "../_shared/handlers.ts";
import { serviceDb } from "../_shared/supabase.ts";

Deno.serve((req) => handleExpire(req, { db: serviceDb(), env: Deno.env }));
