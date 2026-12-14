import Link from 'next/link';
import { NAV, type AdminRole } from '@/lib/roles';

// Dock latéral de 280 px (bureau ≥ 1280), rail de 72 px sur tablette (étiquettes masquées).
export function Sidebar({ role }: { role: AdminRole }) {
  return (
    <aside className="sticky top-0 hidden h-screen shrink-0 border-r border-line bg-well p-4 md:block md:w-[72px] xl:w-[280px]">
      <p className="mb-6 px-2 font-title text-lg font-extrabold tracking-widest text-primaryText">
        <span className="xl:hidden">CP</span>
        <span className="hidden xl:inline">CREATORS PAY</span>
      </p>
      <nav aria-label="Navigation principale" className="flex flex-col gap-1">
        {NAV.filter((n) => n.roles.includes(role)).map((n) => (
          <Link
            key={n.href}
            href={n.href}
            title={n.label}
            className="flex min-h-[44px] items-center rounded-pill px-3 text-sm font-medium text-muted transition-[background-color,color] duration-150 hover:bg-card hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <span className="xl:hidden">{n.label.slice(0, 1)}</span>
            <span className="hidden xl:inline">{n.label}</span>
          </Link>
        ))}
      </nav>
      <form action="/auth/signout" method="post" className="absolute bottom-4 left-4 right-4">
        <button className="min-h-[44px] w-full rounded-pill border border-line bg-card text-sm font-semibold transition-[transform,border-color] duration-150 active:scale-[0.97] hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
          <span className="xl:hidden">⏻</span>
          <span className="hidden xl:inline">Se déconnecter ({role})</span>
        </button>
      </form>
    </aside>
  );
}
