import { test, expect } from '@playwright/test';

test('landing links to login and the product explanation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.floo-hero').getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  await page.getByRole('link', { name: 'Saber mais sobre' }).click();
  await expect(page).toHaveURL(/#como-funciona$/);
  await expect(page.locator('#como-funciona')).toBeInViewport();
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
