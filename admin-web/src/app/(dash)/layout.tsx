import { Badge } from '@/components/ui';
import { Sidebar } from '@/components/Sidebar';
import { ADMIN_ROLES } from '@/lib/roles';
import { requireRole } from '@/lib/session';

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireRole(ADMIN_ROLES);
  return (
    <div className="mx-auto flex min-h-screen max-w-page">
      <Sidebar role={role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-well/60 px-4 py-3 backdrop-blur-md md:px-8">
          <p className="font-title text-xs font-semibold uppercase tracking-widest text-muted">
            Cockpit Administration · Creators Pay
          </p>
          <Badge tone="primary">{role.toUpperCase()}</Badge>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
