import { test, expect } from '@playwright/test';

test('register validates password confirmation and submits to the identity API', async ({ page }) => {
  let payload: Record<string, unknown> | null = null;
  await page.route('**/api/identity/register', async route => {
    expect(route.request().method()).toBe('POST');
    payload = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ message: 'If eligible, a verification message will be sent.' }) });
  });

  await page.goto('/cadastrar');
  await page.getByLabel('Nome completo').fill('Maria Silva');
  await page.getByLabel('E-mail').fill('maria@example.com');
  await page.getByLabel('Senha', { exact: true }).fill('SenhaForte1234!');
  await page.getByLabel('Confirmar senha').fill('SenhaDiferente1234!');
  await page.getByLabel(/Termos de Uso/).check();
  await page.getByLabel(/Política de Privacidade/).check();
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'confirmação de senha' })).toBeVisible();

  await page.route('**/api/identity/login', route => route.fulfill({ status: 401 }));
  await page.getByLabel('Confirmar senha').fill('SenhaForte1234!');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('status')).toContainText('Conta criada!');
  expect(payload).toEqual({
    fullName: 'Maria Silva',
    email: 'maria@example.com',
    password: 'SenhaForte1234!',
    confirmPassword: 'SenhaForte1234!',
    acceptTerms: true,
    acceptPrivacy: true,
  });
});
