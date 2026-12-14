#!/usr/bin/env node
// Données de démonstration : comptes admin / créateur / utilisateur, contenus et offres.
// À lancer en LOCAL ou sur un projet de test (jamais en production) :
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed.mjs
// La clé service_role reste dans votre terminal : elle n'est jamais écrite dans le dépôt.
// Non exécuté dans ce dépôt (pas de Supabase réel disponible pendant le développement).
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis.');
if (process.env.APP_ENV === 'production') throw new Error('Seed interdit en production.');

const PASSWORD = process.env.SEED_PASSWORD ?? 'CreatorsPay!2026';
const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };

async function api(path, init = {}) {
  const res = await fetch(`${url}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

async function ensureUser(email, displayName, appRole, phone) {
  const list = await api(`/auth/v1/admin/users?per_page=1000`);
  const found = (list.users ?? []).find((u) => u.email === email);
  if (found) return found.id;
  const created = await api('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({
      email, password: PASSWORD, email_confirm: true,
      user_metadata: { display_name: displayName, ...(phone ? { phone } : {}) },
      app_metadata: appRole ? { role: appRole } : {},
    }),
  });
  return created.id;
}

const rest = (table, body, prefer = 'return=representation,resolution=ignore-duplicates') =>
  api(`/rest/v1/${table}`, { method: 'POST', headers: { Prefer: prefer }, body: JSON.stringify(body) });

const adminId = await ensureUser('admin@creatorspay.test', 'Admin Creators Pay', 'admin');
await ensureUser('finance@creatorspay.test', 'Finance', 'finance');
const creatorUserId = await ensureUser('createur@creatorspay.test', 'Marie Kamga', null, '699000003');
await ensureUser('utilisateur@creatorspay.test', 'Paul Ndzana', null, '677000004');

const [creator] = await rest('creators?on_conflict=user_id', { user_id: creatorUserId, username: 'marie_dev', description: 'Tutoriels de programmation en français', status: 'approved', validated_at: new Date().toISOString(), validated_by: adminId });
const creatorRow = creator ?? (await api(`/rest/v1/creators?user_id=eq.${creatorUserId}&select=id`))[0];
await rest('creator_wallets?on_conflict=creator_id', { creator_id: creatorRow.id });

const cats = await api('/rest/v1/categories?select=id,slug');
const cat = (slug) => cats.find((c) => c.slug === slug)?.id ?? null;

const demo = [
  { title: 'Introduction à JavaScript (gratuit)', access: 'free', url: 'https://www.youtube.com/watch?v=PkZNo7MFNFg', category: 'tech-code' },
  { title: 'Masterclass React Native', access: 'paid', url: 'https://www.youtube.com/watch?v=0-S5a0eXPoc', category: 'tech-code' },
  { title: 'Supabase de zéro à la production', access: 'paid', url: 'https://www.youtube.com/watch?v=dU7GwCOgvNY', category: 'tech-code' },
];
const contentIds = [];
for (const d of demo) {
  const existing = await api(`/rest/v1/contents?title=eq.${encodeURIComponent(d.title)}&select=id`);
  let id = existing[0]?.id;
  if (!id) {
    const [c] = await rest('contents', { creator_id: creatorRow.id, category_id: cat(d.category), title: d.title, description: 'Contenu de démonstration', access_type: d.access, status: 'draft' });
    id = c.id;
    await rest('content_sources', { content_id: id, youtube_url: d.url });
    await api(`/rest/v1/contents?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'published' }) });
  }
  contentIds.push(id);
}
const offers = await api(`/rest/v1/offers?creator_id=eq.${creatorRow.id}&select=id`);
if (offers.length === 0) {
  const [o] = await rest('offers', { creator_id: creatorRow.id, name: 'Pass 30 jours', description: 'Accès à toutes les masterclasses', price_xaf: 5000, duration_days: 30, status: 'active' });
  await rest('offer_contents', contentIds.slice(1).map((content_id) => ({ offer_id: o.id, content_id })));
}
console.log('Seed terminé. Comptes (mot de passe : %s) :', PASSWORD);
console.log('  admin@creatorspay.test, finance@creatorspay.test, createur@creatorspay.test, utilisateur@creatorspay.test');
