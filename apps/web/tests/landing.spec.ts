import { test, expect } from '@playwright/test';

test('landing explains product status and navigates to its sections', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero').getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  await page.getByRole('link', { name: 'Saber mais sobre' }).click();
  await expect(page).toHaveURL(/#problema$/);
  await expect(page.locator('#problema')).toBeInViewport();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('keyboard users can skip directly to the main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Ir para o conteúdo' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#conteudo$/);
});

test('theme selection persists across reloads', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ativar tema claro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Ativar tema escuro' })).toBeVisible();
  await page.getByRole('button', { name: 'Ativar tema escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
