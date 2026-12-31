import { Badge } from '@/components/ui';
import { Sidebar } from '@/components/Sidebar';
import { ADMIN_ROLES } from '@/lib/roles';
import { requireRole } from '@/lib/session';

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireRole(ADMIN_ROLES);
  return (
    <div className="mx-auto min-h-screen max-w-[1680px] px-3 py-3 sm:px-4 sm:py-4 lg:px-5 lg:py-5">
      <header className="mb-4 flex min-h-[64px] items-center justify-between gap-4 rounded-2xl border border-line bg-card px-4 shadow-card sm:px-6">
        <div>
          <p className="font-title text-sm font-bold text-ink sm:text-base">Creators Pay</p>
          <p className="text-xs text-muted">Espace d’administration</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Badge tone="primary">{role === 'finance' ? 'Finance' : role === 'support' ? 'Support' : 'Admin'}</Badge>
          <form action="/auth/signout" method="post">
            <button className="min-h-10 rounded-xl border border-line bg-card px-3 text-xs font-semibold text-muted transition-colors hover:border-failure/30 hover:bg-failureContainer hover:text-failure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:px-4 sm:text-sm">
              <span className="sm:hidden">Quitter</span><span className="hidden sm:inline">Se déconnecter</span>
            </button>
          </form>
        </div>
      </header>
      <div className="flex flex-col items-stretch gap-4 md:flex-row md:items-start md:gap-5">
        <Sidebar role={role} />
        <main className="min-w-0 flex-1 pb-8 pt-1">{children}</main>
      </div>
    </div>
  );
}
