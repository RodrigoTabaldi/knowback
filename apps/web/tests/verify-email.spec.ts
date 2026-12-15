import { test, expect } from '@playwright/test';

test('email confirmation removes token from URL and only submits after a click', async ({ page }) => {
  const token = 'a'.repeat(43);
  let submitted = false;
  await page.route('**/api/identity/verify-email', route => {
    submitted = true;
    expect(route.request().postDataJSON()).toEqual({ token });
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"verified":true}' });
  });
  const response = await page.goto(`/verify-email?token=${token}`);
  expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  await expect(page.getByRole('button', { name: 'Confirmar e-mail' })).toBeVisible();
  await expect(page).toHaveURL(/\/verify-email$/);
  expect(submitted).toBe(false);
  await page.getByRole('button', { name: 'Confirmar e-mail' }).click();
  await expect(page.getByRole('status')).toContainText('E-mail confirmado');
});

test('invalid verification link is not sent to the API', async ({ page }) => {
  let submitted = false;
  await page.route('**/api/identity/verify-email', route => { submitted = true; return route.abort(); });
  await page.goto('/verify-email?token=invalid');
  await expect(page.getByRole('alert').filter({ hasText: 'link de confirmação' })).toBeVisible();
  expect(submitted).toBe(false);
});
