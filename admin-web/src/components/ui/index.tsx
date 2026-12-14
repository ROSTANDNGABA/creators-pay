import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { buildQueryString, type TableQuery } from '@/lib/table';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-card border border-line bg-card p-5 transition hover:border-primary/40 hover:shadow-halo ${className}`}>{children}</div>;
}

export function MetricCard({ label, value, tone }: { label: string; value: string; tone?: 'success' | 'failure' }) {
  return (
    <Card className="min-w-[180px]">
      <p className="text-sm text-muted">{label}</p>
      <p className={`figure mt-1 font-title text-2xl font-bold ${tone === 'success' ? 'text-success' : tone === 'failure' ? 'text-failure' : ''}`}>{value}</p>
    </Card>
  );
}

const TONES = { success: 'text-success', pending: 'text-pending', failure: 'text-failure', neutral: 'text-muted', primary: 'text-primaryText' } as const;
const BG = { success: 'bg-success/[0.12] border-success/30', pending: 'bg-pending/[0.12] border-pending/30', failure: 'bg-failure/[0.12] border-failure/30', neutral: 'bg-muted/[0.12] border-muted/30', primary: 'bg-primary/[0.12] border-primary/30' } as const;
export type Tone = keyof typeof TONES;
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]} ${BG[tone]}`}>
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
  const v =
    variant === 'primary'
      ? 'bg-primary border-primary text-white hover:shadow-halo'
      : variant === 'secondary'
        ? 'bg-card border-line text-ink hover:border-primary/40'
        : 'bg-failure/[0.12] border-failure/30 text-failure';
  return (
    <button
      {...rest}
      className={`min-h-[44px] rounded-pill border px-5 text-sm font-semibold transition-[transform,opacity,box-shadow,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50 ${v} ${className}`}
    />
  );
}

export const inputClass =
  'min-h-[44px] w-full rounded-pill border border-line bg-well px-4 text-sm text-ink placeholder:text-faint transition-[border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25';

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-title text-3xl font-extrabold">{title}</h1>
      <div className="flex gap-2">{children}</div>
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
    <div className="overflow-hidden rounded-card border border-line bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="whitespace-nowrap px-4 py-3 font-medium">
                  {c.sortable ? (
                    <Link href={qs({ sort: c.key, dir: query.sort === c.key && query.dir === 'desc' ? 'asc' : 'desc', page: 1 })}>
                      {c.label}{query.sort === c.key ? (query.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                    </Link>
                  ) : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-muted">{empty}</td></tr>
            ) : rows.map((r, i) => (
              <tr key={String(r.id ?? i)} className="border-b border-line/60 last:border-0">
                {columns.map((c) => (
                  <td key={c.key} className={`px-4 py-3 ${c.figure ? 'figure' : ''}`}>{c.render ? c.render(r) : String(r[c.key] ?? '—')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-muted">
        <span>{total} résultat(s) · page {query.page}/{pages}</span>
        <span className="flex gap-2">
          {query.page > 1 ? <Link className="rounded-pill border border-line px-4 py-2" href={qs({ page: query.page - 1 })}>Précédent</Link> : null}
          {query.page < pages ? <Link className="rounded-pill border border-line px-4 py-2" href={qs({ page: query.page + 1 })}>Suivant</Link> : null}
        </span>
      </div>
    </div>
  );
}

export function FilterBar({ action, query, statuses, exportHref }: { action: string; query: TableQuery; statuses?: string[]; exportHref?: string }) {
  return (
    <form action={action} className="mb-4 flex flex-wrap gap-3">
      <input name="q" defaultValue={query.q} placeholder="Rechercher…" className={`${inputClass} max-w-xs`} aria-label="Recherche" />
      {statuses ? (
        <select name="status" defaultValue={query.status} className={`${inputClass} max-w-[200px]`} aria-label="Statut">
          <option value="">Tous les statuts</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      ) : null}
      <input type="hidden" name="sort" value={query.sort} />
      <input type="hidden" name="dir" value={query.dir} />
      <button className="min-h-[44px] rounded-pill border border-line bg-card px-5 text-sm font-semibold">Filtrer</button>
      {exportHref ? <a href={exportHref} className="inline-flex min-h-[44px] items-center rounded-pill border border-line bg-card px-5 text-sm font-semibold">Exporter CSV</a> : null}
    </form>
  );
}

export function BarChart({ data, label }: { data: { label: string; value: number }[]; label: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <figure aria-label={label}>
      <figcaption className="mb-3 text-sm text-muted">{label}</figcaption>
      <div className="flex h-36 items-end gap-[3px]">
        {data.map((d, i) => (
          <div key={i} title={`${d.label} : ${d.value}`} className="flex-1 rounded-t-bar bg-primary" style={{ height: `${Math.max((d.value / max) * 100, d.value > 0 ? 3 : 1)}%`, opacity: d.value > 0 ? 1 : 0.25 }} />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-faint"><span>{data[0]?.label}</span><span>{data.at(-1)?.label}</span></div>
    </figure>
  );
}
