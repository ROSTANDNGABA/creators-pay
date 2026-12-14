import { redirect } from 'next/navigation';
import { Button, Card, inputClass } from '@/components/ui';
import { parseRole, homeFor } from '@/lib/roles';
import { supabaseServer } from '@/lib/supabase/server';

async function login(formData: FormData) {
  'use server';
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email: String(formData.get('email') ?? '').trim(), password: String(formData.get('password') ?? '') });
  if (error) redirect('/login?error=invalid');
  const { data } = await supabase.auth.getUser();
  const role = parseRole(data.user?.app_metadata?.role);
  if (!role) {
    await supabase.auth.signOut();
    redirect('/login?error=forbidden');
  }
  redirect(homeFor(role));
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const msg = error === 'invalid' ? 'E-mail ou mot de passe incorrect.' : error === 'forbidden' ? 'Ce compte n’a pas accès à l’administration.' : '';
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <Card className="w-full max-w-md">
        <p className="mb-4 font-title text-sm font-extrabold tracking-widest text-primary">CREATORS PAY</p>
        <h1 className="mb-6 font-title text-2xl font-extrabold">Administration</h1>
        <form action={login} className="flex flex-col gap-4">
          <label className="text-sm text-muted">Adresse e-mail<input name="email" type="email" required autoComplete="email" className={`${inputClass} mt-1`} /></label>
          <label className="text-sm text-muted">Mot de passe<input name="password" type="password" required autoComplete="current-password" className={`${inputClass} mt-1`} /></label>
          {msg ? <p role="alert" className="text-sm text-failure">{msg}</p> : null}
          <Button type="submit">Se connecter</Button>
        </form>
      </Card>
    </main>
  );
}
