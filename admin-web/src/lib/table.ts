// Tri, filtre et pagination côté serveur : paramètres d'URL validés avant d'atteindre la requête.
export const PAGE_SIZE = 20;

export type TableQuery = { page: number; sort: string; dir: 'asc' | 'desc'; q: string; status: string };

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export function parseTableQuery(raw: Raw, allowedSorts: string[], defaultSort: string): TableQuery {
  const pageNum = Number.parseInt(one(raw.page), 10);
  const sort = allowedSorts.includes(one(raw.sort)) ? one(raw.sort) : defaultSort;
  return {
    page: Number.isFinite(pageNum) && pageNum > 0 ? Math.min(pageNum, 10_000) : 1,
    sort,
    dir: one(raw.dir) === 'asc' ? 'asc' : 'desc',
    // Caractères qui casseraient la syntaxe d'un filtre PostgREST retirés.
    q: one(raw.q).replace(/[%,()*\\]/g, ' ').trim().slice(0, 80),
    status: one(raw.status).replace(/[^a-z_]/g, '').slice(0, 30),
  };
}

export function rangeFor(page: number, size = PAGE_SIZE): [number, number] {
  return [(page - 1) * size, page * size - 1];
}

export function buildQueryString(base: Record<string, string | number | undefined>, patch: Record<string, string | number | undefined>): string {
  const merged = { ...base, ...patch };
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== '' && !(k === 'page' && v === 1)) p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
}
