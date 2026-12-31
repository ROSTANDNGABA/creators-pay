'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { NAV, type AdminRole } from '@/lib/roles';

const GROUPS = [
  { label: 'Vue générale', hrefs: ['/'] },
  { label: 'Plateforme', hrefs: ['/creators', '/contents', '/reports', '/categories', '/accounts'] },
  { label: 'Finance', hrefs: ['/transactions', '/payouts'] },
  { label: 'Pilotage', hrefs: ['/audit', '/settings'] },
];

const ICONS: Record<string, ReactNode> = {
  '/': <><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5v10h13v-10M9 19.5v-6h6v6" /></>,
  '/creators': <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.5-3.1 2.3-4.7 5.5-4.7s5 1.6 5.5 4.7M16 5.2a3.1 3.1 0 0 1 0 5.9M17 14.5c2.2.6 3.4 2 3.7 4.5" /></>,
  '/contents': <><rect x="3.2" y="4" width="17.6" height="16" rx="3" /><path d="m10 8 5.8 4-5.8 4z" /></>,
  '/reports': <><path d="M5 21V4" /><path d="M5 5c4-3 7 3 14 0v9c-7 3-10-3-14 0" /></>,
  '/categories': <><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>,
  '/accounts': <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.5-3.1 2.3-4.7 5.5-4.7s5 1.6 5.5 4.7M17 8h4M19 6v4" /></>,
  '/transactions': <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3 9h18M7 15h4" /></>,
  '/payouts': <><path d="M4 8h15m0 0-4-4m4 4-4 4M20 16H5m0 0 4-4m-4 4 4 4" /></>,
  '/audit': <><path d="M8 5h12M8 12h12M8 19h12M4 5h.01M4 12h.01M4 19h.01" /></>,
  '/settings': <><path d="M4 7h10M18 7h2M4 17h2m4 0h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
};

function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white">
        <Image src="/creators-pay-logo.png" alt="" width={40} height={40} className="h-full w-full object-cover" />
      </span>
      <span className="min-w-0">
        <span className="block font-title text-[15px] font-bold tracking-tight text-ink">Creators Pay</span>
        <span className="block text-[11px] text-muted">Administration</span>
      </span>
    </div>
  );
}

function NavIcon({ href }: { href: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0">{ICONS[href]}</svg>;
}

function NavItem({ href, label, active, compact = false }: { href: string; label: string; active: boolean; compact?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      title={label}
      className={compact
        ? `flex min-w-[78px] flex-col items-center gap-1.5 rounded-xl px-3 py-2 text-[10px] font-medium ${active ? 'bg-primary text-white' : 'text-muted hover:bg-well hover:text-ink'}`
        : `flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors ${active ? 'bg-primary text-white shadow-sm' : 'text-muted hover:bg-well hover:text-ink'}`}
    >
      <NavIcon href={href} />
      <span className={compact ? 'whitespace-nowrap' : ''}>{label}</span>
    </Link>
  );
}

export function Sidebar({ role }: { role: AdminRole }) {
  const pathname = usePathname();
  const allowed = NAV.filter((item) => item.roles.includes(role));
  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-[252px] shrink-0 flex-col rounded-[24px] border border-line bg-card px-3 py-5 shadow-card md:flex">
        <Brand />
        <nav aria-label="Navigation principale" className="mt-8 flex flex-1 flex-col gap-6 overflow-y-auto px-1">
          {GROUPS.map((group) => {
            const items = group.hrefs.map((href) => allowed.find((item) => item.href === href)).filter((item) => item !== undefined);
            if (items.length === 0) return null;
            return (
              <div key={group.label}>
                <p className="mb-2 px-3 text-[11px] font-semibold text-faint">{group.label}</p>
                <div className="flex flex-col gap-1">
                  {items.map((item) => <NavItem key={item.href} href={item.href} label={item.label} active={isActive(item.href)} />)}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="mt-5 rounded-2xl bg-well px-4 py-3">
          <p className="text-xs font-semibold text-ink">Session sécurisée</p>
          <p className="mt-1 text-[11px] text-muted">Accès {role === 'finance' ? 'financier' : role === 'support' ? 'support' : 'administrateur'}</p>
        </div>
      </aside>

      <nav aria-label="Navigation mobile" className="sticky top-2 z-20 mb-4 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-card p-2 shadow-card md:hidden">
        {allowed.map((item) => <NavItem key={item.href} href={item.href} label={item.label} active={isActive(item.href)} compact />)}
      </nav>
    </>
  );
}
