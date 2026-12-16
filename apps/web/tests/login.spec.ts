import { test, expect } from '@playwright/test';

test('login displays errors and redirects to the workspace after the API responds', async ({ page }) => {
  let succeed = false;
  await page.route('**/api/identity/login', async route => {
    expect(route.request().method()).toBe('POST');
    await route.fulfill({
      status: succeed ? 200 : 401,
      contentType: 'application/json',
      body: JSON.stringify(succeed ? { authenticated: true } : { message: 'Invalid credentials' }),
    });
  });
  await page.route('**/api/identity/session', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"test"}' }),
  );
  await page.route('**/api/organizations', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/identity/logout', route => route.fulfill({ status: 204 }));

  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill('user@example.com');
  await page.getByLabel('Senha', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'E-mail ou senha inválidos' })).toBeVisible();

  succeed = true;
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/area$/);
  await expect(page.getByRole('heading', { name: 'O que sua equipe sabe começa aqui.' })).toBeVisible();
  await page.locator('summary[aria-label="Conta"]').click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('link', { name: 'Entrar na conta' })).toBeVisible();
});
