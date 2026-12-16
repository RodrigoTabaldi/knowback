import { test, expect } from '@playwright/test';

test('workspace navigation keeps history and isolates company content', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ json: { userId: 'user' } }));
  await page.route('**/api/organizations', route => route.fulfill({ json: [{ id: 'one', name: 'Empresa A', slug: 'a', role: 'owner' }, { id: 'two', name: 'Empresa B', slug: 'b', role: 'member' }] }));
  await page.route('**/api/organizations/**', route => route.fulfill({ json: route.request().url().endsWith('/structure') ? { departments: [], jobTitles: [] } : [] }));
  await page.goto('/area');
  await expect(page.getByRole('heading', { name: /Empresa A/ })).toBeVisible();
  await page.getByRole('link', { name: 'Conhecimento' }).click();
  await expect(page).toHaveURL(/#conhecimento$/);
  await expect(page.getByLabel('Pesquisar conteúdo publicado')).toBeVisible();
  await page.getByRole('link', { name: 'Continuidade' }).click();
  await expect(page.getByRole('heading', { name: 'Continuidade' })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('Pesquisar conteúdo publicado')).toBeVisible();
  await page.getByLabel('Selecionar empresa').selectOption('two');
  await expect(page.getByRole('link', { name: 'Administração' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Início', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Empresa B/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
