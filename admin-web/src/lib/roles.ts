export type AdminRole = 'admin' | 'finance' | 'support';
export const ADMIN_ROLES: AdminRole[] = ['admin', 'finance', 'support'];

export function parseRole(raw: unknown): AdminRole | null {
  return raw === 'admin' || raw === 'finance' || raw === 'support' ? raw : null;
}

export type NavItem = { href: string; label: string; roles: AdminRole[] };

// La barrière réelle reste la RLS ; ce tableau évite d'afficher des écrans vides ou refusés.
export const NAV: NavItem[] = [
  { href: '/', label: 'Tableau de bord', roles: ['admin', 'finance'] },
  { href: '/creators', label: 'Créateurs', roles: ['admin', 'support'] },
  { href: '/contents', label: 'Contenus', roles: ['admin', 'support'] },
  { href: '/reports', label: 'Signalements', roles: ['admin'] },
  { href: '/transactions', label: 'Transactions', roles: ['admin', 'finance'] },
  { href: '/payouts', label: 'Retraits', roles: ['admin', 'finance'] },
  { href: '/categories', label: 'Catégories', roles: ['admin'] },
  { href: '/accounts', label: 'Comptes', roles: ['admin'] },
  { href: '/settings', label: 'Paramètres', roles: ['admin'] },
  { href: '/audit', label: 'Journal d’audit', roles: ['admin'] },
];

export function canAccess(role: AdminRole | null, pathname: string): boolean {
  if (!role) return false;
  if (pathname === '/login' || pathname === '/auth/signout' || pathname.startsWith('/_next') || pathname === '/forbidden') return true;
  const item = NAV.filter((n) => (n.href === '/' ? pathname === '/' : pathname === n.href || pathname.startsWith(n.href + '/') || pathname.startsWith('/api/export/' + n.href.slice(1))))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (pathname.startsWith('/api/export/')) {
    const table = pathname.split('/')[3];
    const map: Record<string, AdminRole[]> = { payments: ['admin', 'finance'], withdrawals: ['admin', 'finance'], creators: ['admin', 'support'], contents: ['admin', 'support'], audit: ['admin'], reports: ['admin'] };
    return !!map[table]?.includes(role);
  }
  return !!item && item.roles.includes(role);
}

export function homeFor(role: AdminRole): string {
  return NAV.find((n) => n.roles.includes(role))?.href ?? '/forbidden';
}
