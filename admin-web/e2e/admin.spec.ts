import { expect, test, type Page } from '@playwright/test';

const STUB = 'http://localhost:54399';
async function login(page: Page, email: string, password = 'motdepasse-test') {
  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL((u) => u.pathname !== '/login' || u.searchParams.has('error'));
}

test.beforeEach(async ({ request }) => { await request.get(`${STUB}/__reset`); });

test('non connecté : redirigé vers /login', async ({ page }) => {
  await page.goto('/payouts');
  await expect(page).toHaveURL(/\/login$/);
});

test('mauvais mot de passe : message d’erreur', async ({ page }) => {
  await login(page, 'admin@test.cm', 'mauvais');
  await expect(page.locator('p[role="alert"]')).toContainText('incorrect');
});

test('compte sans rôle d’administration : accès refusé', async ({ page }) => {
  await login(page, 'user@test.cm');
  await expect(page.locator('p[role="alert"]')).toContainText('n’a pas accès');
  await page.goto('/');
  await expect(page).toHaveURL(/\/login/);
});

test('admin : tableau de bord avec les indicateurs', async ({ page }) => {
  await login(page, 'admin@test.cm');
  await expect(page.getByRole('heading', { name: 'Vue d’ensemble' })).toBeVisible();
  await expect(page.getByText('Volume des paiements', { exact: true }).locator('..')).toContainText('5');
  await expect(page.getByText('creator_a')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: /Paramètres/ })).toBeAttached();
});

test('finance : voit les retraits, pas les paramètres', async ({ page }) => {
  await login(page, 'finance@test.cm');
  await page.goto('/settings');
  await expect(page).not.toHaveURL(/settings/);
  await page.goto('/payouts');
  await expect(page.getByRole('heading', { name: 'Retraits' })).toBeVisible();
  await expect(page.getByText('@creator_a')).toBeVisible();
});

test('finance : approuver un retrait appelle la RPC process_withdrawal', async ({ page, request }) => {
  await login(page, 'finance@test.cm');
  await page.goto('/payouts');
  await page.getByRole('button', { name: 'Approuver', exact: true }).first().click();
  await expect(page.getByRole('status')).toContainText('enregistrée');
  const calls = await (await request.get(`${STUB}/__calls`)).json();
  const c = calls.find((x: { fn: string }) => x.fn === 'process_withdrawal');
  expect(c.body).toMatchObject({ p_withdrawal_id: 'w-1', p_action: 'approve' });
  expect(c.as).toBe('finance@test.cm');
});

test('export CSV : refusé sans session, autorisé pour finance sur les paiements seulement', async ({ page, request, context }) => {
  const anon = await request.get('/api/export/payments', { maxRedirects: 0 });
  expect([307, 308, 302, 303]).toContain(anon.status());
  await login(page, 'finance@test.cm');
  const ok = await context.request.get('/api/export/payments');
  expect(ok.status()).toBe(200);
  expect(ok.headers()['content-type']).toContain('text/csv');
  const forbidden = await context.request.get('/api/export/audit', { maxRedirects: 0 });
  expect([403, 307, 308]).toContain(forbidden.status());
});

test('aucune clé service_role dans les pages servies', async ({ page }) => {
  await login(page, 'admin@test.cm');
  const html = await page.content();
  expect(html).not.toMatch(/service_role/i);
});
