// Faux Supabase (Auth + PostgREST) pour les tests E2E de l'administration.
// CE N'EST PAS Supabase : il valide le comportement de l'application (middleware, rôles, actions serveur),
// pas la base ni la RLS (couvertes par supabase/tests/*.sql).
import http from 'node:http';

const PORT = Number(process.env.STUB_PORT ?? 54399);
const users = {
  'admin@test.cm': { id: 'u-admin', role: 'admin' },
  'finance@test.cm': { id: 'u-fin', role: 'finance' },
  'user@test.cm': { id: 'u-user', role: undefined },
};
const calls = [];
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const tokenFor = (email) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: users[email].id, email, exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
const emailFromToken = (t) => { try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).email; } catch { return null; } };
const userObj = (email) => ({ id: users[email].id, aud: 'authenticated', email, app_metadata: users[email].role ? { role: users[email].role } : {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' });

const withdrawals = [
  { id: 'w-1', amount_xaf: 4000, payment_method: 'mtn_momo', account_reference: '237699000003', status: 'pending', created_at: '2026-12-13T09:00:00Z', creators: { username: 'creator_a' } },
];
const dashboard = {
  ok: true, users: 5, creators_approved: 1, creators_pending: 0, active_subscriptions: 1, gross_xaf: 5000, commission_xaf: 750, fees_xaf: 0,
  pending_withdrawals: 1, pending_withdrawals_xaf: 4000, open_reports: 0,
  revenue_30d: Array.from({ length: 30 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, '0')}`, gross_xaf: i === 29 ? 5000 : 0 })),
  top_creators: [{ username: 'creator_a', gross_xaf: 5000 }],
};

const json = (res, status, body, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((r) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => r(d ? JSON.parse(d) : {})); });

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const bearer = (req.headers.authorization ?? '').replace('Bearer ', '');
  if (url.pathname === '/__calls') return json(res, 200, calls);
  if (url.pathname === '/__reset') { calls.length = 0; return json(res, 200, {}); }
  if (url.pathname === '/auth/v1/token') {
    const body = await readBody(req);
    if (!users[body.email] || body.password !== 'motdepasse-test') return json(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
    return json(res, 200, { access_token: tokenFor(body.email), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user: userObj(body.email) });
  }
  if (url.pathname === '/auth/v1/user') {
    const email = emailFromToken(bearer);
    return email && users[email] ? json(res, 200, userObj(email)) : json(res, 401, { message: 'invalid JWT' });
  }
  if (url.pathname === '/auth/v1/logout') { res.writeHead(204); return res.end(); }
  if (url.pathname.startsWith('/rest/v1/rpc/')) {
    const fn = url.pathname.split('/').pop();
    const body = await readBody(req);
    calls.push({ fn, body, as: emailFromToken(bearer) });
    if (fn === 'admin_dashboard') return json(res, 200, dashboard);
    return json(res, 200, { ok: true });
  }
  if (url.pathname.startsWith('/rest/v1/')) {
    const table = url.pathname.split('/').pop();
    const rows = table === 'withdrawals' ? withdrawals : [];
    return json(res, 200, rows, { 'content-range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` });
  }
  json(res, 404, { message: 'not found' });
}).listen(PORT, () => console.log(`stub supabase on ${PORT}`));
