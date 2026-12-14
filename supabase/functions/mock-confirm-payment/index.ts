import { handleMockConfirm } from "../_shared/handlers.ts";
import { serviceDb } from "../_shared/supabase.ts";

Deno.serve((req) => handleMockConfirm(req, { db: serviceDb(), env: Deno.env }));
