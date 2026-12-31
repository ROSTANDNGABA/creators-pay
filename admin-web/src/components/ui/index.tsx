import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { buildQueryString, type TableQuery } from '@/lib/table';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-card border border-line bg-card p-5 shadow-card ${className}`}>{children}</div>;
}

export function MetricCard({ label, value, tone }: { label: string; value: string; tone?: 'success' | 'failure' }) {
  return (
    <Card className="min-w-[180px] p-5">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className={`figure mt-3 font-title text-2xl font-bold tracking-tight ${tone === 'success' ? 'text-success' : tone === 'failure' ? 'text-failure' : 'text-ink'}`}>{value}</p>
    </Card>
  );
}

const TONES = { success: 'text-success', pending: 'text-pending', failure: 'text-failure', neutral: 'text-muted', primary: 'text-primaryText' } as const;
const BG = { success: 'bg-successContainer border-success/20', pending: 'bg-pendingContainer border-pending/20', failure: 'bg-failureContainer border-failure/20', neutral: 'bg-well border-line', primary: 'bg-cardHigh border-primary/15' } as const;
export type Tone = keyof typeof TONES;

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-semibold ${TONES[tone]} ${BG[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}

export function statusTone(s: string): Tone {
  if (['succeeded', 'approved', 'paid', 'active', 'published', 'reviewed', 'actioned'].includes(s)) return 'success';
  if (['pending', 'pending_review', 'processing', 'draft'].includes(s)) return 'pending';
  if (['failed', 'rejected', 'suspended', 'cancelled', 'expired'].includes(s)) return 'failure';
  return 'neutral';
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'destructive' };
export function Button({ variant = 'primary', className = '', ...rest }: BtnProps) {
  const variantClass = variant === 'primary'
    ? 'border-primary bg-primary text-onPrimary hover:bg-primaryContainer'
    : variant === 'secondary'
      ? 'border-line bg-card text-ink hover:border-primary/25 hover:bg-well'
      : 'border-failure/20 bg-failureContainer text-failure hover:border-failure/40';

  return (
    <button
      {...rest}
      className={`min-h-[42px] rounded-xl border px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 ${variantClass} ${className}`}
    />
  );
}

export const inputClass = 'min-h-[44px] w-full rounded-xl border border-line bg-well px-4 text-sm text-ink placeholder:text-faint transition-[border-color,box-shadow] focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20';

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-title text-[26px] font-bold tracking-tight text-ink sm:text-[30px]">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{subtitle}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

export type Column<T> = { key: string; label: string; sortable?: boolean; render?: (row: T) => ReactNode; figure?: boolean };

export function DataTable<T extends Record<string, unknown>>({ columns, rows, base, query, total, empty = 'Aucun résultat.' }: {
  columns: Column<T>[]; rows: T[]; base: string; query: TableQuery; total: number; empty?: string;
}) {
  const pages = Math.max(Math.ceil(total / 20), 1);
  const qs = (patch: Record<string, string | number | undefined>) =>
    base + buildQueryString({ q: query.q, status: query.status, sort: query.sort, dir: query.dir, page: query.page }, patch);

  return (
    <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line bg-well text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold">
                  {column.sortable ? (
                    <Link className="rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40" href={qs({ sort: column.key, dir: query.sort === column.key && query.dir === 'desc' ? 'asc' : 'desc', page: 1 })}>
                      {column.label}{query.sort === column.key ? (query.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                    </Link>
                  ) : column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-muted">{empty}</td></tr>
            ) : rows.map((row, index) => (
              <tr key={String(row.id ?? index)} className="border-b border-line/70 last:border-0 hover:bg-well/70">
                {columns.map((column) => (
                  <td key={column.key} className={`px-4 py-3.5 align-middle ${column.figure ? 'figure' : ''}`}>
                    {column.render ? column.render(row) : String(row[column.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted sm:text-sm">
        <span>{total} résultat(s) · page {query.page}/{pages}</span>
        <span className="flex gap-2">
          {query.page > 1 ? <Link className="rounded-lg border border-line px-3 py-2 text-ink hover:bg-well" href={qs({ page: query.page - 1 })}>Précédent</Link> : null}
          {query.page < pages ? <Link className="rounded-lg border border-line px-3 py-2 text-ink hover:bg-well" href={qs({ page: query.page + 1 })}>Suivant</Link> : null}
        </span>
      </div>
    </div>
  );
}

export function FilterBar({ action, query, statuses, exportHref }: { action: string; query: TableQuery; statuses?: string[]; exportHref?: string }) {
  return (
    <form action={action} className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-3 shadow-card">
      <input name="q" defaultValue={query.q} placeholder="Rechercher…" className={`${inputClass} max-w-sm`} aria-label="Recherche" />
      {statuses ? (
        <select name="status" defaultValue={query.status} className={`${inputClass} max-w-[220px]`} aria-label="Statut">
          <option value="">Tous les statuts</option>
          {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
      ) : null}
      <input type="hidden" name="sort" value={query.sort} />
      <input type="hidden" name="dir" value={query.dir} />
      <button className="min-h-[44px] rounded-xl border border-primary bg-primary px-5 text-sm font-semibold text-onPrimary hover:bg-primaryContainer">Filtrer</button>
      {exportHref ? <a href={exportHref} className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-card px-5 text-sm font-semibold text-ink hover:bg-well">Exporter CSV</a> : null}
    </form>
  );
}

export function BarChart({ data, label }: { data: { label: string; value: number }[]; label: string }) {
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <figure aria-label={label}>
      <figcaption className="mb-5 text-sm font-semibold text-ink">{label}</figcaption>
      <div className="relative h-48 border-b border-line bg-[linear-gradient(to_top,transparent_24.5%,#e7ece8_25%,transparent_25.5%,transparent_49.5%,#e7ece8_50%,transparent_50.5%,transparent_74.5%,#e7ece8_75%,transparent_75.5%)] sm:h-56">
        <div className="absolute inset-0 flex items-end gap-1.5 px-1 sm:gap-3 sm:px-3">
          {data.map((item, index) => (
            <div key={`${item.label}-${index}`} title={`${item.label} : ${item.value.toLocaleString('fr-FR')} XAF`} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
              <div className={`w-full max-w-10 rounded-t-lg ${index === data.length - 1 ? 'bg-success' : 'bg-primary'}`} style={{ height: `${Math.max((item.value / max) * 100, item.value > 0 ? 3 : 1)}%` }} />
              <span className="pointer-events-none absolute -top-8 hidden whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[10px] text-white group-hover:block">{item.value.toLocaleString('fr-FR')} XAF</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 grid gap-1 text-center text-[10px] text-muted sm:text-xs" style={{ gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))` }}>
        {data.map((item, index) => <span key={`${item.label}-${index}`} className="truncate">{item.label}</span>)}
      </div>
    </figure>
  );
}
