import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const route of ['/', '/entrar', '/cadastrar', '/recuperar-senha', '/area']) {
  test(`accessibility checks for ${route}`, async ({ page }) => {
    if (route === '/area') await page.route('**/api/identity/session', handler => handler.fulfill({ status: 401 }));
    await page.goto(route);
    if (route === '/') await expect(page.locator('.floo-composer-box')).toHaveCSS('opacity', '1');
    if (route === '/area') await expect(page.getByText('Sua sessão não está ativa.')).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });
}

test('login in light theme meets automated accessibility checks', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('knowback-theme', 'light'));
  await page.goto('/entrar');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
});
