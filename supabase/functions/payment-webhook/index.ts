import { handleWebhook } from "../_shared/handlers.ts";
import { selectProvider } from "../_shared/providers.ts";
import { serviceDb } from "../_shared/supabase.ts";

// Pas de vérification JWT : l'appelant est le fournisseur (voir supabase/config.toml, verify_jwt = false).
// L'authenticité est contrôlée par provider.parseWebhook() puis le statut est re-vérifié par provider.verify().
Deno.serve((req) => handleWebhook(req, { db: serviceDb(), provider: selectProvider(Deno.env) }));
