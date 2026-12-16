import { test, expect } from '@playwright/test';

test('escopos e vínculos usam a estrutura real da empresa', async ({ page }) => {
  const structure = { departments: [{ id: 'd1', name: 'Suporte' }, { id: 'd2', name: 'Operações' }], jobTitles: [{ id: 'j1', name: 'Analista', description: '' }, { id: 'j2', name: 'Líder', description: '' }] };
  const member = { userId: 'person', fullName: 'Ana', email: 'ana@example.test', role: 'member', status: 'active', departmentIds: ['d1', 'd2'], jobTitleIds: ['j1', 'j2'] };
  let created: unknown;
  let updated: unknown;
  let path: unknown;
  await page.route('**/api/identity/session', route => route.fulfill({ json: { userId: 'owner' } }));
  await page.route('**/api/organizations', route => route.fulfill({ json: [{ id: 'one', name: 'Empresa', slug: 'empresa', role: 'owner' }] }));
  await page.route('**/api/organizations/one/**', route => {
    const url = route.request().url();
    const method = route.request().method();
    if (url.endsWith('/structure')) return route.fulfill({ json: structure });
    if (url.endsWith('/members')) return route.fulfill({ json: [member] });
    if (url.endsWith('/members/person/context')) { updated = route.request().postDataJSON(); return route.fulfill({ json: { updated: true } }); }
    if (url.endsWith('/learning-paths') && method === 'POST') { path = route.request().postDataJSON(); return route.fulfill({ json: { id: 'p1' } }); }
    if (url.endsWith('/knowledge') && method === 'POST') { created = route.request().postDataJSON(); return route.fulfill({ json: { id: 'k1' } }); }
    return route.fulfill({ json: [] });
  });
  await page.goto('/area#conhecimento');
  await page.getByLabel('Título', { exact: true }).fill('Procedimento');
  await page.getByLabel('Conteúdo', { exact: true }).fill('Descrição');
  await page.getByLabel('Visibilidade').selectOption('department');
  await page.locator('#knowledge-department').selectOption('d2');
  await page.getByRole('button', { name: 'Salvar rascunho' }).click();
  await expect.poll(() => created).toEqual({ title: 'Procedimento', body: 'Descrição', visibility: 'department', departmentId: 'd2' });
  await page.getByRole('link', { name: 'Administração' }).click();
  await page.getByRole('button', { name: 'Vincular contexto' }).click();
  await expect.poll(() => updated).toEqual({ departmentIds: ['d1', 'd2'], jobTitleIds: ['j1', 'j2'] });
  await page.getByRole('link', { name: 'Aprendizado' }).click();
  await page.getByLabel('Título da trilha').fill('Integração');
  await page.locator('#learning-dept-id').selectOption('d1');
  await page.getByRole('button', { name: 'Criar trilha' }).click();
  await expect.poll(() => path).toEqual({ title: 'Integração', departmentId: 'd1', jobTitleId: null });
});
