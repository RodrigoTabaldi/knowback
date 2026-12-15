import { test, expect } from '@playwright/test';

test('account checks the server session and logs out', async ({ page }) => {
  let authenticated = true;
  await page.route('**/api/identity/session', route => route.fulfill({ status: authenticated ? 200 : 401, contentType: 'application/json', body: authenticated ? '{"userId":"test"}' : '{}' }));
  await page.route('**/api/identity/logout', route => { authenticated = false; return route.fulfill({ status: 204 }); });
  await page.goto('/area');
  await expect(page.getByRole('status')).toContainText('Sessão ativa');
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('link', { name: 'Entrar na conta' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Sua sessão não está ativa.')).toBeVisible();
});

test('account reports an unavailable service without claiming a session', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 503 }));
  await page.goto('/area');
  await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível verificar sua conta' })).toBeVisible();
});

test('organization creation reports conflicts and waits for API confirmation', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"test"}' }));
  let conflict = true;
  await page.route('**/api/organizations', async route => {
    expect(route.request().postDataJSON()).toEqual({ name: 'Empresa', slug: 'empresa' });
    await route.fulfill({ status: conflict ? 409 : 201, contentType: 'application/json', body: conflict ? '{}' : '{"id":"test-id"}' });
  });
  await page.goto('/area');
  await page.getByLabel('Nome da empresa').fill('Empresa');
  await page.getByLabel('Identificador', { exact: true }).fill('empresa');
  await page.getByRole('button', { name: 'Criar empresa' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'identificador já está em uso' })).toBeVisible();
  conflict = false;
  await page.getByRole('button', { name: 'Criar empresa' }).click();
  await expect(page.getByText('Empresa criada. Identificador interno: test-id')).toBeVisible();
});
