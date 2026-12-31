import { redirect } from 'next/navigation';
import Image from 'next/image';
import { Button, inputClass } from '@/components/ui';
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
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#edf3ff] px-4 py-6 sm:px-8 sm:py-10 lg:px-12">
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-1/4 h-[430px] w-[430px] rounded-full bg-[#d6e4ff]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-[420px] w-[420px] rounded-full bg-[#dbe8ff]" />
      <section aria-label="Connexion à Creators Pay" className="relative grid w-full max-w-[1260px] overflow-hidden rounded-[28px] border-[3px] border-[#185b97] bg-white shadow-[0_28px_90px_rgba(26,70,118,0.16)] lg:min-h-[620px] lg:grid-cols-[minmax(340px,0.78fr)_minmax(0,1.22fr)]">
        <div className="relative z-10 flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-11 lg:px-12 xl:px-16">
          <div className="mb-9 flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-[#e3eaf2] bg-white shadow-sm">
              <Image src="/creators-pay-logo.png" alt="" width={48} height={48} className="h-full w-full object-cover" />
            </span>
            <div>
              <p className="font-title text-base font-extrabold tracking-tight text-[#182c45]">Creators Pay</p>
              <p className="mt-0.5 text-xs text-[#78889a]">Administration &amp; Finance</p>
            </div>
          </div>

          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#3279ba]">Espace sécurisé</p>
          <h1 className="font-title text-[32px] font-extrabold leading-tight tracking-tight text-[#1b3049] sm:text-[38px]">Connexion</h1>
          <p className="mb-8 mt-3 max-w-sm text-sm leading-6 text-[#718198]">Connectez-vous pour piloter la plateforme et suivre son activité.</p>

          <form action={login} className="flex flex-col gap-5">
            <label htmlFor="admin-email" className="text-xs font-semibold text-[#40536b]">
              Adresse e-mail
              <input id="admin-email" name="email" type="email" required autoComplete="email" placeholder="nom@exemple.com" className={`${inputClass} mt-2 min-h-12 rounded-xl border-[#dce5ef] bg-[#f7f9fc] text-sm focus-visible:border-[#287bc0] focus-visible:ring-[#287bc0]/20`} />
            </label>
            <label htmlFor="admin-password" className="text-xs font-semibold text-[#40536b]">
              Mot de passe
              <input id="admin-password" name="password" type="password" required autoComplete="current-password" placeholder="Saisissez votre mot de passe" className={`${inputClass} mt-2 min-h-12 rounded-xl border-[#dce5ef] bg-[#f7f9fc] text-sm focus-visible:border-[#287bc0] focus-visible:ring-[#287bc0]/20`} />
            </label>
            {msg ? <p role="alert" className="rounded-xl border border-failure/20 bg-failureContainer px-3 py-2.5 text-sm text-failure">{msg}</p> : null}
            <Button type="submit" className="mt-1 min-h-12 w-full rounded-xl border-[#287bc0] bg-[#287bc0] text-white shadow-[0_8px_18px_rgba(40,123,192,0.22)] hover:border-[#1e68a7] hover:bg-[#1e68a7]">Se connecter <span aria-hidden="true" className="ml-1">→</span></Button>
          </form>
          <p className="mt-7 border-t border-[#e7edf4] pt-5 text-xs leading-5 text-[#8997a8]">Accès réservé aux comptes disposant d’un rôle d’administration ou de finance.</p>
        </div>

        <div aria-hidden="true" className="relative hidden min-h-[540px] items-center justify-center overflow-hidden bg-[linear-gradient(145deg,#f7faff_0%,#eaf2ff_100%)] lg:flex">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#dce8ff]" />
          <div className="absolute -bottom-28 left-0 h-80 w-80 rounded-full bg-[#d9e7ff]" />
          <DashboardIllustration />
          <div className="absolute bottom-8 left-10 right-10 flex items-center justify-between text-xs text-[#8090a5]">
            <span>Une vue claire sur votre plateforme</span>
            <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#19a477]" />Paiements &amp; créateurs</span>
          </div>
        </div>
      </section>
      <p className="relative mt-5 text-center text-[11px] text-[#8493a7]">CREATORS PAY <span className="mx-1.5">·</span> Accès protégé</p>
    </main>
  );
}

function DashboardIllustration() {
  return (
    <svg viewBox="0 0 720 500" className="relative z-10 w-full max-w-[700px] px-5" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="365" cy="424" rx="266" ry="22" fill="#CBD9ED" opacity=".58" />
      <path d="M163 115c22-57 87-80 142-61 33-36 91-33 119 5 55-29 119 3 126 59 39 23 51 72 26 108-1 49-43 84-92 79H214c-68 4-111-53-92-111-14-31 2-69 41-79Z" fill="#DCE8FF" />
      <circle cx="541" cy="95" r="11" fill="#74A9F0" />
      <path d="m136 89 18-8 23 22-18 19-23-33Z" fill="#A9C5F4" />
      <path d="m164 75 21 6-8 22-23-22 10-6Z" fill="#709CE4" />

      <rect x="199" y="151" width="352" height="226" rx="16" fill="#204C83" opacity=".12" />
      <rect x="188" y="139" width="352" height="226" rx="14" fill="white" stroke="#315F95" strokeWidth="3" />
      <rect x="188" y="139" width="352" height="34" rx="13" fill="#F3F7FD" />
      <path d="M188 163h352" stroke="#DFE8F4" />
      <circle cx="207" cy="156" r="4" fill="#94B2DC" />
      <circle cx="221" cy="156" r="4" fill="#B8C9E0" />
      <circle cx="235" cy="156" r="4" fill="#B8C9E0" />
      <rect x="208" y="188" width="66" height="13" rx="6.5" fill="#DDE8F7" />
      <rect x="208" y="212" width="108" height="7" rx="3.5" fill="#E9EFF7" />
      <rect x="208" y="226" width="81" height="7" rx="3.5" fill="#E9EFF7" />
      <rect x="208" y="249" width="94" height="75" rx="9" fill="#F3F7FC" />
      <path d="M223 307v-23m17 23v-39m17 39v-31m17 31v-48m17 48v-20" stroke="#4E8FD2" strokeWidth="9" strokeLinecap="round" />
      <circle cx="376" cy="251" r="60" fill="#E7F0FD" />
      <path d="M376 191a60 60 0 0 1 49.6 93.8L376 251v-60Z" fill="#417FC5" />
      <path d="M425.6 284.8A60 60 0 0 1 318.7 268l57.3-17 49.6 33.8Z" fill="#78A9EA" />
      <path d="M318.7 268A60 60 0 0 1 376 191v60l-57.3 17Z" fill="#A9C8F4" />
      <rect x="455" y="199" width="59" height="9" rx="4.5" fill="#D6E3F4" />
      <rect x="455" y="217" width="43" height="7" rx="3.5" fill="#E4ECF6" />
      <circle cx="461" cy="247" r="7" fill="#4A8BD0" /><rect x="475" y="243" width="37" height="7" rx="3.5" fill="#D6E3F4" />
      <circle cx="461" cy="267" r="7" fill="#86B4EE" /><rect x="475" y="263" width="29" height="7" rx="3.5" fill="#D6E3F4" />
      <circle cx="461" cy="287" r="7" fill="#B4D0F5" /><rect x="475" y="283" width="34" height="7" rx="3.5" fill="#D6E3F4" />

      <rect x="105" y="283" width="102" height="76" rx="8" fill="white" stroke="#4174AF" strokeWidth="2" />
      <path d="M116 347v-18m17 18v-31m17 31v-24m17 24v-42m17 42v-28" stroke="#5D9BE0" strokeWidth="8" strokeLinecap="round" />
      <path d="M128 360h57l15 15h-86l14-15Z" fill="#9BB8DD" />

      <rect x="463" y="368" width="22" height="35" rx="3" fill="#7BA5DA" />
      <rect x="490" y="346" width="24" height="57" rx="3" fill="#578BCB" />
      <rect x="520" y="326" width="21" height="77" rx="3" fill="#A9C6EA" />
      <path d="M456 404h92" stroke="#55799F" strokeWidth="3" strokeLinecap="round" />

      <circle cx="158" cy="213" r="14" fill="#F4B596" />
      <path d="M144 210c0-17 26-22 31-2l-4 5-5-10-19 10-3-3Z" fill="#263F5E" />
      <path d="M145 231c8-8 20-8 27 0l7 47h-39l5-47Z" fill="#397AB9" />
      <path d="m144 243-20 27m42-26 16 19" stroke="#F4B596" strokeWidth="8" strokeLinecap="round" />
      <path d="m148 278-6 48m21-48 8 48" stroke="#253F5F" strokeWidth="9" strokeLinecap="round" />
      <path d="m135 330 12 1m22 0 13 4" stroke="#273F5F" strokeWidth="6" strokeLinecap="round" />

      <circle cx="594" cy="217" r="14" fill="#F1B18E" />
      <path d="M579 214c1-19 29-22 31-1l-5 8-5-12-18 10-3-5Z" fill="#284460" />
      <path d="M581 235c7-9 20-9 27 0l5 47h-38l6-47Z" fill="#4D85C2" />
      <path d="m581 248-17 22m39-22 16 17" stroke="#F1B18E" strokeWidth="8" strokeLinecap="round" />
      <path d="m584 282-7 47m22-47 7 47" stroke="#29445F" strokeWidth="9" strokeLinecap="round" />
      <path d="m572 333 12 1m23 0 13 3" stroke="#29445F" strokeWidth="6" strokeLinecap="round" />
      <path d="M564 269h-16" stroke="#50769F" strokeWidth="2" strokeDasharray="4 5" />
    </svg>
  );
}
