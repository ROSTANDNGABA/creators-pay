// Déclarations minimales du runtime Deno/Edge Functions pour que le typecheck
// (tsc) fonctionne sans dépendre des types Deno complets. La vérité runtime
// reste celle de Supabase Edge Functions.
declare namespace Deno {
  export const env: {
    get(key: string): string | undefined;
  };
  export function serve(
    handler: (req: Request) => Response | Promise<Response>
  ): void;
  export function test(
    name: string,
    fn: () => void | Promise<void>
  ): void;
}

// Les Edge Functions importent supabase-js via un spécifieur npm: résolu par Deno.
// tsc ne connaît pas ce schéma, on le déclare donc pour éviter TS2307.
declare module 'npm:@supabase/supabase-js@2' {
  export function createClient(
    supabaseUrl: string,
    supabaseKey: string,
    options?: Record<string, unknown>
  ): any;
}

declare module 'https://esm.sh/@supabase/supabase-js@2' {
  export function createClient(
    supabaseUrl: string,
    supabaseKey: string,
    options?: Record<string, unknown>
  ): any;
}
