import { test, expect } from '@playwright/test';

test('password reset request and confirmation strip token and submit to API', async ({ page }) => {
  await page.route('**/api/identity/password-reset/request', async route => {
    expect(route.request().postDataJSON()).toEqual({ email: 'user@example.com' });
    await route.fulfill({ status: 202, contentType: 'application/json', body: '{"message":"ok"}' });
  });

  await page.goto('/recuperar-senha');
  await page.getByLabel('E-mail da conta').fill('user@example.com');
  await page.getByRole('button', { name: 'Solicitar recuperação' }).click();
  await expect(page.getByRole('status')).toContainText('Se existir uma conta verificada para esse e-mail, enviaremos o link de recuperação.');

  const token = 'b'.repeat(43);
  await page.route('**/api/identity/password-reset/confirm', async route => {
    expect(route.request().postDataJSON()).toEqual({
      token,
      password: 'NovaSenhaForte1234!',
      confirmPassword: 'NovaSenhaForte1234!',
    });
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"reset":true}' });
  });

  await page.goto(`/recuperar-senha?token=${token}`);
  await expect(page).toHaveURL(/\/recuperar-senha$/);
  await page.getByLabel(/Nova senha/).fill('NovaSenhaForte1234!');
  await page.getByLabel('Confirmar nova senha').fill('NovaSenhaForte1234!');
  await page.getByRole('button', { name: 'Redefinir senha' }).click();
  await expect(page.getByRole('status')).toContainText('Senha redefinida com sucesso!');
});
