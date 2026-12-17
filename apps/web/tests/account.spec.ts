import { test, expect } from '@playwright/test';

test('account checks the server session and logs out', async ({ page }) => {
  let authenticated = true;
  await page.route('**/api/identity/session', route => route.fulfill({ status: authenticated ? 200 : 401, contentType: 'application/json', body: authenticated ? '{"userId":"test"}' : '{}' }));
  await page.route('**/api/identity/logout', route => { authenticated = false; return route.fulfill({ status: 204 }); });
  await page.route('**/api/organizations', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"one","name":"Empresa A","slug":"empresa-a","role":"owner"}]' }));
  await page.goto('/area');
  await expect(page.getByLabel('Selecionar empresa')).toHaveValue('one');
  await expect(page.getByRole('heading', { name: /Empresa A/ })).toBeVisible();
  await page.locator('summary[aria-label="Conta"]').click();
  await expect(page.getByText('Sessão ativa')).toBeVisible();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('link', { name: 'Entrar na conta' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Sua sessão não está ativa.')).toBeVisible();
});

test('account reports an unavailable service without claiming a session', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 503 }));
  await page.goto('/area');
  await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível verificar sua conta' })).toBeVisible();
});

test('an owner can create a code and a user can submit a code to join', async ({ page }) => {
  const code = 'a'.repeat(43);
  await page.route('**/api/identity/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"test"}' }));
  await page.route('**/api/organizations', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"one","name":"Empresa A","slug":"a","role":"owner"}]' }));
  await page.route('**/api/organizations/one/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: route.request().url().endsWith('/structure') ? '{"departments":[],"jobTitles":[]}' : '[]' }));
  await page.route('**/api/organizations/one/continuity-interviews', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/organizations/one/invitations', route => route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ token: code }) }));
  await page.route('**/api/organizations/invitations/accept', route => { expect(route.request().postDataJSON()).toEqual({ token: code }); return route.fulfill({ status: 201, contentType: 'application/json', body: '{"joined":true}' }); });
  await page.goto('/area#administracao');
  await page.getByRole('button', { name: 'Criar código de convite' }).click();
  await expect(page.getByText(`Código: ${code}`)).toBeVisible();
  await page.getByRole('link', { name: 'Empresas' }).click();
  await page.getByLabel('Código de convite').fill(code);
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page.getByText('Convite aceito.')).toBeVisible();
});

test('selecting a company loads only its authorized interviews and switching clears the previous list', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"test"}' }));
  await page.route('**/api/organizations', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"one","name":"Empresa A","slug":"a","role":"owner"},{"id":"two","name":"Empresa B","slug":"b","role":"member"}]' }));
  await page.route('**/api/organizations/one/continuity-interviews', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"interview","reason":"vacation","status":"in_progress","can_edit":true}]' }));
  await page.route('**/api/organizations/two/continuity-interviews', route => route.fulfill({ status: 403 }));
  await page.goto('/area#continuidade');
  await expect(page.getByText('Férias — Em andamento')).toBeVisible();
  await page.getByLabel('Selecionar empresa').selectOption('two');
  await expect(page.getByText('Férias — Em andamento')).toHaveCount(0);
  await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível carregar as entrevistas' })).toBeVisible();
});

test('creates an interview for the authenticated user and reloads the list', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"user-one"}' }));
  await page.route('**/api/organizations', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"one","name":"Empresa A","slug":"a","role":"member"}]' }));
  let created = false;
  await page.route('**/api/organizations/one/continuity-interviews', route => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({ subjectUserId: 'user-one', reason: 'vacation' });
      created = true;
      return route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"interview"}' });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: created ? '[{"id":"interview","reason":"vacation","status":"draft","can_edit":true}]' : '[]' });
  });
  await page.goto('/area#continuidade');
  await page.getByRole('button', { name: 'Criar minha entrevista' }).click();
  await expect(page.getByText('Férias — Rascunho')).toBeVisible();
  let status = 'draft';
  await page.unroute('**/api/organizations/one/continuity-interviews');
  await page.route('**/api/organizations/one/continuity-interviews', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 'interview', reason: 'vacation', status, can_edit: true }]) }));
  let answers: { id: string; question: string; answer: string }[] = [];
  await page.route('**/api/organizations/one/continuity-interviews/interview/answers', route => {
    if (route.request().method() === 'POST') { answers = [{ id: 'answer', ...route.request().postDataJSON() }]; return route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"answer"}' }); }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answers) });
  });
  await page.route('**/api/organizations/one/continuity-interviews/interview/status', route => { status = route.request().postDataJSON().status; return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ status }) }); });
  await page.getByRole('button', { name: 'Abrir entrevista' }).click();
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  await page.getByLabel('Pergunta', { exact: true }).fill('Qual procedimento?');
  await page.getByLabel('Resposta', { exact: true }).fill('Procedimento informado');
  await page.getByRole('button', { name: 'Salvar resposta' }).click();
  await expect(page.getByText('Procedimento informado')).toBeVisible();
  await page.getByRole('button', { name: 'Concluir entrevista' }).click();
  await expect(page.getByText('Férias — Concluída')).toBeVisible();
});

test('organization creation reports conflicts and waits for API confirmation', async ({ page }) => {
  await page.route('**/api/identity/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"userId":"test"}' }));
  let conflict = true;
  await page.route('**/api/organizations', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    expect(route.request().postDataJSON()).toEqual({ name: 'Empresa', slug: 'empresa' });
    await route.fulfill({ status: conflict ? 409 : 201, contentType: 'application/json', body: conflict ? '{}' : '{"id":"test-id"}' });
  });
  await page.goto('/area#empresas');
  await page.getByLabel('Nome da empresa').fill('Empresa');
  await page.getByLabel('Identificador', { exact: true }).fill('empresa');
  await page.getByRole('button', { name: 'Criar empresa' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'identificador já está em uso' })).toBeVisible();
  conflict = false;
  await page.getByRole('button', { name: 'Criar empresa' }).click();
  await expect(page.getByText('Empresa criada. Identificador interno: test-id')).toBeVisible();
});

test('owner can list and create learning paths and revoke all sessions', async ({ page }) => {
  const deptId = '11111111-1111-4111-8111-111111111111';
  let paths = [{ id: 'p1', title: 'Onboarding Técnico', status: 'draft' }];
  let revokedAll = false;

  await page.route('**/api/identity/session', route => route.fulfill({ status: revokedAll ? 401 : 200, contentType: 'application/json', body: revokedAll ? '{}' : '{"userId":"test"}' }));
  await page.route('**/api/identity/logout-all', route => { revokedAll = true; return route.fulfill({ status: 204 }); });
  await page.route('**/api/organizations', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[{"id":"one","name":"Empresa A","slug":"a","role":"owner"}]' }));
  await page.route('**/api/organizations/one/continuity-interviews', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/organizations/one/structure', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ departments: [{ id: deptId, name: 'Suporte' }], jobTitles: [] }) }));
  await page.route('**/api/organizations/one/knowledge**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/organizations/one/learning-paths', route => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as { title: string; departmentId: string | null; jobTitleId: string | null };
      expect(body).toEqual({ title: 'Trilha Suporte', departmentId: deptId, jobTitleId: null });
      paths = [...paths, { id: 'p2', title: body.title, status: 'draft' }];
      return route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"p2"}' });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paths) });
  });

  await page.goto('/area#aprendizado');
  await expect(page.getByText('Onboarding Técnico')).toBeVisible();
  await page.getByLabel('Título da trilha').fill('Trilha Suporte');
  await page.locator('#learning-dept-id').selectOption(deptId);
  await page.getByRole('button', { name: 'Criar trilha' }).click();
  await expect(page.getByText('Trilha Suporte')).toBeVisible();

  await page.locator('summary[aria-label="Conta"]').click();
  await page.getByRole('button', { name: 'Encerrar todas as sessões' }).click();
  await expect(page.getByText('Sua sessão não está ativa.')).toBeVisible();
});
