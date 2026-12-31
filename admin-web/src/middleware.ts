import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { canAccess, homeFor, parseRole } from '@/lib/roles';

// Garde d'accès : session valide + rôle admin/finance/support. La RLS reste la vraie barrière.
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  const path = req.nextUrl.pathname;
  const { data } = await supabase.auth.getUser();
  const role = parseRole(data.user?.app_metadata?.role);

  if (path === '/login') return data.user && role ? NextResponse.redirect(new URL(homeFor(role), req.url)) : res;
  if (!data.user) return NextResponse.redirect(new URL('/login', req.url));
  if (!role) return NextResponse.redirect(new URL('/login?error=forbidden', req.url));
  if (!canAccess(role, path)) return NextResponse.redirect(new URL(path === '/' ? homeFor(role) : '/forbidden', req.url));
  return res;
}

// Les ressources publiques (logo, polices, feuilles de style) sont déjà publiques :
// ne les redirige pas vers /login ou /forbidden.
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|ico|woff2?|ttf|css|js|map)$).*)'],
};
