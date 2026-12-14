import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Clé anon uniquement : toute lecture/écriture passe par la RLS et les RPC. Aucune clé service_role ici.
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* appelé depuis un Server Component : le middleware rafraîchit la session */
        }
      },
    },
  });
}
