import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ json: { userId: 'user' } }));
  await page.route('**/api/organizations', route => route.fulfill({ json: [{ id: 'one', name: 'Empresa', slug: 'empresa', role: 'owner' }] }));
  await page.route('**/api/organizations/one/**', route => route.fulfill({ json: route.request().url().endsWith('/structure') ? { departments: [], jobTitles: [] } : [] }));
  await page.goto('/area#inicio');
});

test('opens the summary and shows honest availability', async ({ page }) => {
  await page.getByRole('button', { name: 'Ver guia' }).click();
  const guide = page.locator('#guia-knowback');
  await expect(guide.getByRole('heading', { name: /Seu conhecimento/ })).toBeVisible();
  await expect(guide.locator('.platform-summary-content > div')).toHaveCount(3);
  await expect(guide).toContainText('Uma IA que entende seu contexto');
  await expect(guide.getByRole('button', { name: 'Baixar documentação' })).toBeDisabled();
  await expect(guide).toContainText('PDF disponível em breve');
});

test('final screen shows the future video and links to knowledge', async ({ page }) => {
  await expect(page.locator('.platform-video-placeholder')).toContainText('Em breve');
  await expect(page.locator('.platform-video-frame iframe')).toHaveCount(0);
  await page.locator('.platform-final-screen').getByRole('link', { name: 'Conhecimento' }).click();
  await expect(page).toHaveURL(/#conhecimento$/);
  await expect(page.locator('#knowledge-search')).toBeVisible();
});
