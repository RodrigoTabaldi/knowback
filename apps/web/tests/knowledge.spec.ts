import { test, expect } from '@playwright/test';

test('author creates, submits, approves, publishes and searches knowledge', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"user"}' }));
  await page.route('**/api/organizations', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"one","name":"Empresa A","slug":"a","role":"owner"}]' }));
  await page.route('**/api/organizations/one/continuity-interviews', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  let status = '', title = '', body = '';
  await page.route('**/api/organizations/one/knowledge**', route => {
    const request = route.request();
    if (request.url().endsWith('/status')) { status = request.postDataJSON().status; return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ status }) }); }
    if (request.method() === 'POST') { ({ title, body } = request.postDataJSON()); status = 'draft'; return route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"entry"}' }); }
    const term = new URL(request.url()).searchParams.get('q');
    const items = status && (!term || (status === 'published' && title.toLowerCase().includes(term.toLowerCase()))) ? [{ id: 'entry', title, body, status, can_submit: status === 'draft', can_review: status === 'pending_review', can_publish: status === 'approved' }] : [];
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(items) });
  });
  await page.goto('/area'); await page.getByRole('button', { name: 'Selecionar Empresa A' }).click();
  await page.getByLabel('Título', { exact: true }).fill('Impressora'); await page.getByLabel('Conteúdo', { exact: true }).fill('Reinicie o equipamento.');
  await page.getByRole('button', { name: 'Salvar rascunho' }).click();
  await page.getByRole('button', { name: 'Enviar para revisão' }).click();
  await page.getByRole('button', { name: 'Aprovar' }).click(); await page.getByRole('button', { name: 'Publicar' }).click();
  await expect(page.getByText('Publicado', { exact: true })).toBeVisible();
  await page.getByLabel('Pesquisar conteúdo publicado').fill('impressora'); await page.getByRole('button', { name: 'Pesquisar' }).click();
  await expect(page.getByText('Reinicie o equipamento.')).toBeVisible();
});

test('a regular member can register and submit a resolution without administrator permission', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"user"}' }));
  await page.route('**/api/organizations', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"one","name":"Empresa A","slug":"a","role":"member"}]' }));
  await page.route('**/api/organizations/one/continuity-interviews', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  let status = '';
  await page.route('**/api/organizations/one/knowledge**', route => {
    const request = route.request();
    if (request.url().endsWith('/status')) { status = request.postDataJSON().status; return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ status }) }); }
    if (request.method() === 'POST') { status = 'draft'; return route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"entry"}' }); }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(status ? [{ id: 'entry', title: 'Resolução', body: 'Reiniciar', status, can_submit: status === 'draft', can_review: false, can_publish: false }] : []) });
  });
  await page.goto('/area'); await page.getByRole('button', { name: 'Selecionar Empresa A' }).click();
  await page.getByLabel('Título', { exact: true }).fill('Resolução'); await page.getByLabel('Conteúdo', { exact: true }).fill('Reiniciar');
  await page.getByRole('button', { name: 'Salvar rascunho' }).click(); await page.getByRole('button', { name: 'Enviar para revisão' }).click();
  await expect(page.getByText('Em revisão', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aprovar' })).toHaveCount(0);
});

test('knowledge pagination loads the next and previous page', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"user"}' }));
  await page.route('**/api/organizations', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"one","name":"Empresa A","slug":"a","role":"member"}]' }));
  await page.route('**/api/organizations/one/continuity-interviews', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/organizations/one/knowledge**', route => {
    const pageNumber = new URL(route.request().url()).searchParams.get('page');
    const items = pageNumber === '1' ? [{ id: 'last', title: 'Último conhecimento', body: 'Conteúdo final', status: 'published', can_submit: false, can_review: false, can_publish: false }] : Array.from({ length: 50 }, (_, index) => ({ id: String(index), title: `Conhecimento ${index}`, body: 'Conteúdo', status: 'published', can_submit: false, can_review: false, can_publish: false }));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(items) });
  });
  await page.goto('/area'); await page.getByRole('button', { name: 'Selecionar Empresa A' }).click();
  await page.getByRole('button', { name: 'Próxima página' }).click();
  await expect(page.getByText('Último conhecimento')).toBeVisible();
  await page.getByRole('button', { name: 'Página anterior' }).click();
  await expect(page.getByText('Conhecimento 0', { exact: true })).toBeVisible();
});
