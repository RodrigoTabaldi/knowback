import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test.skip(process.env.KNOWBACK_REAL_E2E !== 'true', 'Requires disposable API, PostgreSQL and Mailpit');

test('real registration, email verification, organization, invitation and published knowledge', async ({ browser }) => {
  test.setTimeout(120000);
  const ownerContext = await browser.newContext({ baseURL: 'http://127.0.0.1:3100' }), memberContext = await browser.newContext({ baseURL: 'http://127.0.0.1:3100' });
  const owner = await ownerContext.newPage(), member = await memberContext.newPage();
  const password = `local-test-${randomUUID()}`;
  const mailpit = process.env.KNOWBACK_TEST_MAILPIT_API ?? 'http://127.0.0.1:18025';
  const register = async (page: Page) => {
    const email = `${randomUUID()}@example.test`;
    await page.goto('/entrar');
    const response = await page.evaluate(async ({ email, password }) => {
      const result = await fetch('/api/identity/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName: 'Teste local', email, password, confirmPassword: password, acceptTerms: true, acceptPrivacy: true }) });
      return result.status;
    }, { email, password });
    expect(response).toBe(202);
    let messageId = '';
    await expect.poll(async () => {
      const result = await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
      const data = await result.json() as { messages: { ID: string }[] };
      messageId = data.messages[0]?.ID ?? '';
      return messageId !== '';
    }, { timeout: 30000 }).toBe(true);
    const message = await (await fetch(`${mailpit}/api/v1/message/${messageId}`)).json() as { Text: string };
    const link = message.Text.match(/http:\/\/127\.0\.0\.1:3100\/verify-email\?token=[A-Za-z0-9_-]{43}/)?.[0];
    expect(link).toBeTruthy();
    await page.goto(link!);
    await page.getByRole('button', { name: 'Confirmar e-mail' }).click();
    await expect(page.getByText('E-mail confirmado. Agora você pode entrar.')).toBeVisible();
    await page.goto('/entrar'); await page.getByLabel('E-mail').fill(email); await page.getByLabel('Senha', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/\/area$/);
    await expect(page.locator('summary[aria-label="Conta"]')).toBeVisible();
  };
  try {
    await register(owner);
    const slug = `empresa-${randomUUID()}`;
    await owner.getByRole('link', { name: 'Empresas' }).click();
    await owner.getByLabel('Nome da empresa').fill('Empresa de teste'); await owner.getByLabel('Identificador', { exact: true }).fill(slug);
    await owner.getByRole('button', { name: 'Criar empresa' }).click();
    await owner.getByRole('link', { name: 'Administração' }).click();
    await owner.getByRole('button', { name: 'Criar código de convite' }).click();
    const token = await owner.locator('code').innerText(); expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    await owner.getByRole('link', { name: 'Conhecimento' }).click();
    await owner.getByLabel('Título', { exact: true }).fill('Reparo de impressora'); await owner.getByLabel('Conteúdo', { exact: true }).fill('Reinicie a impressora.');
    await owner.getByRole('button', { name: 'Salvar rascunho' }).click(); await owner.getByRole('button', { name: 'Enviar para revisão' }).click();
    await owner.getByRole('button', { name: 'Aprovar' }).click(); await owner.getByRole('button', { name: 'Publicar' }).click();
    await expect(owner.getByText('Publicado', { exact: true })).toBeVisible();
    await owner.getByLabel('Título', { exact: true }).fill('Rascunho privado'); await owner.getByLabel('Conteúdo', { exact: true }).fill('Não publicado.');
    await owner.getByRole('button', { name: 'Salvar rascunho' }).click();
    await register(member);
    await member.getByRole('link', { name: 'Empresas' }).click();
    await member.getByLabel('Código de convite').fill(token); await member.getByRole('button', { name: 'Aceitar convite' }).click();
    await member.getByRole('link', { name: 'Conhecimento' }).click();
    await expect(member.getByText('Rascunho privado')).toHaveCount(0);
    await member.getByLabel('Pesquisar conteúdo publicado').fill('impressora'); await member.getByRole('button', { name: 'Pesquisar' }).click();
    await expect(member.getByText('Reinicie a impressora.')).toBeVisible();
    await member.getByLabel('Título', { exact: true }).fill('Resolução do funcionário'); await member.getByLabel('Conteúdo', { exact: true }).fill('Reinicie o serviço.');
    await member.getByRole('button', { name: 'Salvar rascunho' }).click(); await member.getByRole('button', { name: 'Enviar para revisão' }).click();
    await expect(member.getByText('Em revisão', { exact: true })).toBeVisible();
    await expect(member.getByRole('button', { name: 'Aprovar' })).toHaveCount(0);
    await member.getByRole('link', { name: 'Continuidade' }).click();
    await member.getByRole('button', { name: 'Criar minha entrevista' }).click();
    await member.getByRole('button', { name: 'Abrir entrevista' }).click();
    await member.getByRole('button', { name: 'Iniciar entrevista' }).click();
    await member.getByLabel('Pergunta', { exact: true }).fill('Qual procedimento?');
    await member.getByLabel('Resposta', { exact: true }).fill('Reinicie o processo.');
    await member.getByRole('button', { name: 'Salvar resposta' }).click();
    await expect(member.getByText('Reinicie o processo.')).toBeVisible();
    await member.getByRole('button', { name: 'Concluir entrevista' }).click();
    await expect(member.getByText('Férias — Concluída')).toBeVisible();
    await member.getByRole('link', { name: 'Empresas' }).click();
    await member.getByLabel('Nome da empresa').fill('Empresa isolada');
    await member.getByLabel('Identificador', { exact: true }).fill(`isolada-${randomUUID()}`);
    await member.getByRole('button', { name: 'Criar empresa' }).click();
    const message = member.getByText('Empresa criada. Identificador interno:');
    await expect(message).toBeVisible();
    const otherOrganizationId = (await message.innerText()).split(': ').at(-1)!;
    expect(otherOrganizationId).toMatch(/^[0-9a-f-]{36}$/);
    const forbidden = await owner.evaluate(async id => (await fetch(`/api/organizations/${id}/knowledge`)).status, otherOrganizationId);
    expect(forbidden).toBe(403);
    await member.locator('summary[aria-label="Conta"]').click();
    await member.getByRole('button', { name: 'Sair da conta' }).click();
    await expect(member.getByText('Sua sessão não está ativa.')).toBeVisible();
  } finally { await ownerContext.close(); await memberContext.close(); }
});
