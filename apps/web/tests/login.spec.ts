import { test, expect } from '@playwright/test';

test('login displays errors and only confirms success after the API responds', async ({ page }) => {
  let succeed = false;
  await page.route('**/api/identity/login', async route => {
    expect(route.request().method()).toBe('POST');
    await route.fulfill({ status: succeed ? 200 : 401, contentType: 'application/json', body: JSON.stringify(succeed ? { authenticated: true } : { message: 'Invalid credentials' }) });
  });
  await page.route('**/api/identity/logout', route => route.fulfill({ status: 204 }));
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill('user@example.com');
  await page.getByLabel('Senha').fill('wrong-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'E-mail ou senha inválidos' })).toBeVisible();
  succeed = true;
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('status')).toContainText('Sessão iniciada');
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
});
