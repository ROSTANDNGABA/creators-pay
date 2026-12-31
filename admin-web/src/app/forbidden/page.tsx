import Link from 'next/link';
import { Card } from '@/components/ui';
import { homeFor, parseRole } from '@/lib/roles';
import { supabaseServer } from '@/lib/supabase/server';

const ROLE_LABEL: Record<'admin' | 'finance' | 'support', string> = {
  admin: 'Administrateur',
  finance: 'Gestion financière',
  support: 'Support',
};

const ROLE_ACCESS: Record<'admin' | 'finance' | 'support', string> = {
  admin: 'Votre compte administrateur a accès à toutes les sections du tableau de bord.',
  finance: 'Votre rôle finance donne accès au tableau de bord, aux transactions et aux retraits.',
  support: 'Votre rôle support donne accès à la gestion des créateurs et des contenus.',
};

export default async function Forbidden() {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  const role = parseRole(data.user?.app_metadata?.role);
  const home = role ? homeFor(role) : '/login';

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-bg p-6">
      <div aria-hidden="true" className="pointer-events-none absolute -top-44 left-1/2 h-[440px] w-[720px] -translate-x-1/2 rounded-full bg-successContainer/60 blur-3xl" />
      <Card className="relative w-full max-w-md p-8 text-center sm:p-10">
        <span className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-failureContainer font-title text-xl font-extrabold text-failure">!</span>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-muted">Creators Pay</p>
        <h1 className="font-title text-2xl font-extrabold tracking-tight text-ink">Accès limité</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Cette page n’est pas accessible avec le rôle attribué à votre compte.</p>
        {role ? (
          <div className="my-5 rounded-xl bg-well px-4 py-3 text-left">
            <p className="text-xs text-muted">Compte connecté</p>
            <p className="mt-1 break-all text-sm font-semibold text-ink">{data.user?.email}</p>
            <p className="mt-2 text-xs font-semibold text-primary">Rôle : {ROLE_LABEL[role]}</p>
            <p className="mt-2 text-xs leading-5 text-muted">{ROLE_ACCESS[role]}</p>
          </div>
        ) : (
          <p className="my-5 rounded-xl bg-well px-4 py-3 text-left text-xs leading-5 text-muted">Aucun rôle autorisé n’est associé à cette session. L’accès doit être attribué dans <code>app_metadata.role</code> par un administrateur.</p>
        )}
        <Link href={home} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-primary bg-primary px-4 text-sm font-semibold text-onPrimary transition-colors hover:bg-primaryContainer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">Retour à mon espace</Link>
        <form action="/auth/signout" method="post" className="mt-3">
          <button className="min-h-11 w-full rounded-xl px-4 text-sm font-semibold text-muted hover:bg-well hover:text-ink">Se déconnecter</button>
        </form>
      </Card>
    </main>
  );
}
