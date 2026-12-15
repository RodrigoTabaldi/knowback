# KnowBack

**O conhecimento permanece, mesmo quando as pessoas vão embora.**

A KnowBack é uma plataforma SaaS B2B em desenvolvimento para preservar, organizar e transferir conhecimento empresarial. Seu objetivo é tornar procedimentos, experiências e soluções acessíveis às pessoas autorizadas, apoiando treinamento e continuidade das equipes.

> **Estado do projeto:** protótipo parcial. Há componentes reais de identidade, organizações, treinamento e transferência, mas o fluxo completo de conhecimento, o RAG e o assistente ainda não estão operacionais. Não utilize dados reais nem considere o sistema pronto para produção. Veja [CONTEXTO.md](CONTEXTO.md) e [o estado de implementação](docs/implementation-status.md).

## Encontre o que precisa

| Quero... | Caminho |
| --- | --- |
| Entender o produto e suas hipóteses | [Contexto](CONTEXTO.md#visão-de-produto) · [Brief da startup](docs/product/brief-startup.md) |
| Rodar o projeto localmente | [Primeiros passos](#primeiros-passos) |
| Executar testes | [Verificações](#verificações) |
| Saber o que já funciona | [Estado dos módulos](CONTEXTO.md#estado-real-dos-módulos) |
| Continuar a implementação | [Como continuar](CONTEXTO.md#como-continuar-sem-perder-contexto) |

## O que existe hoje

- API NestJS/Fastify com Swagger, liveness e readiness; identidade habilitada mediante configuração explícita.
- Serviços de cadastro, verificação de e-mail, sessão e revogação, com PostgreSQL; outbox e worker SMTP separados para verificação.
- Criação autenticada de empresa, proprietário e departamentos padrão; rotas iniciais de trilhas e entrevistas.
- Frontend Next.js com página pública, temas claro/escuro, login, confirmação de e-mail e página inicial de conta. A identidade no frontend é habilitada explicitamente.
- Funções e contratos iniciais de busca, RAG e assistente; eles ainda não formam uma experiência integrada.
- Ambiente local com PostgreSQL/pgvector, MinIO, ElasticMQ e Mailpit; testes unitários, de integração e de navegador.

## Organização do projeto

```text
apps/api/                    API NestJS, migrations e worker de e-mail
apps/web/                    Aplicação Next.js
services/ingestion-worker/   Componentes Python de ingestão e RAG
infrastructure/docker/       Serviços locais via Docker Compose
docs/                        Produto, arquitetura, segurança e histórico
CONTEXTO.md                  Visão consolidada e guia de continuidade
```

## Requisitos

- Node.js 22, conforme o workflow de CI, e pnpm **10.28.2**.
- Docker e Docker Compose para PostgreSQL e serviços locais.
- Python **3.12** e [uv](https://docs.astral.sh/uv/) para o projeto Python.
- Navegador Chromium do Playwright para testes de interface.

Os comandos abaixo são exemplos de desenvolvimento local. O banco e as credenciais do Compose são apenas para desenvolvimento. Nunca execute testes de integração contra banco com dados reais: eles criam e removem dados de teste.

## Primeiros passos

Na raiz do repositório:

```bash
pnpm install --frozen-lockfile
docker compose -f infrastructure/docker/compose.yml up -d postgres mailpit
pnpm build
```

Defina `DATABASE_URL` no ambiente do processo e aplique as migrations. Exemplo **PowerShell** para o banco local do Compose:

```powershell
$env:DATABASE_URL = 'postgresql://knowback:knowback@localhost:5432/knowback'
pnpm --filter @knowback/api migration:up
```

> Copiar `.env.example` para `.env` não carrega automaticamente essas variáveis nos processos atuais. Exporte-as no shell ou configure seu ambiente de execução antes de iniciar a API e o worker.

### API

Sem configuração adicional, a API inicia em modo mínimo com `GET /health` e Swagger. `GET /health/ready` retorna 503 enquanto a identidade não estiver habilitada.

```bash
pnpm --filter @knowback/api start
```

Com a porta padrão, a documentação fica em [http://localhost:3001/docs](http://localhost:3001/docs). Para habilitar as rotas iniciais de identidade e organizações, configure no processo da API:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL. |
| `PORT` | Porta da API; padrão `3001`. |
| `IDENTITY_ENABLED` | Defina `true` para registrar os módulos de identidade e rotas empresariais iniciais. |
| `WEB_ORIGIN` | Origem exata do frontend, por exemplo `http://localhost:3000` em desenvolvimento. |
| `IDENTITY_DELIVERY_KEY_BASE64` | Chave aleatória de 32 bytes, em base64, para cifrar a outbox de e-mail. |
| `IDENTITY_RATE_LIMIT_KEY_BASE64` | Outra chave aleatória de 32 bytes, em base64, distinta da chave de entrega. |

Gere as chaves localmente com um gerador criptográfico e mantenha-as fora do repositório e dos logs. Para manter sessões e entregas entre reinícios, preserve as mesmas chaves de modo seguro. O valor de `WEB_ORIGIN` deve coincidir exatamente com a origem acessada pelo navegador; não misture `localhost` e `127.0.0.1`.

<details>
<summary>Exemplo PowerShell para uma instalação local nova</summary>

No terminal em que a API será iniciada, após configurar `DATABASE_URL` e aplicar as migrations:

```powershell
$env:IDENTITY_ENABLED = 'true'
$env:WEB_ORIGIN = 'http://localhost:3000'
$env:IDENTITY_DELIVERY_KEY_BASE64 = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64'))"
$env:IDENTITY_RATE_LIMIT_KEY_BASE64 = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64'))"
pnpm --filter @knowback/api start
```

Esse exemplo cria chaves novas apenas para um ambiente local novo. Em um ambiente existente, reutilize as chaves guardadas com segurança: trocar a chave de entrega impede a leitura de itens já cifrados na outbox. O worker precisa receber a mesma chave de entrega da API.

</details>

### Frontend

```bash
pnpm --filter @knowback/web dev
```

A página pública fica em [http://localhost:3000](http://localhost:3000). Para exibir as telas iniciais de identidade, defina `NEXT_PUBLIC_IDENTITY_ENABLED=true` **antes de iniciar ou compilar o frontend**. O proxy do Next.js usa `API_INTERNAL_ORIGIN`, com padrão `http://127.0.0.1:3001`. A API também precisa estar habilitada e configurada. Ainda não há workspace completo, cadastro pela interface ou listagem de empresas.

Em outro terminal PowerShell, para o frontend local:

```powershell
$env:NEXT_PUBLIC_IDENTITY_ENABLED = 'true'
pnpm --filter @knowback/web dev
```

### Entrega de e-mail de verificação

Execute o worker em um processo separado, após o build e as migrations. Ele precisa de `DATABASE_URL`, `WEB_ORIGIN` e da **mesma** `IDENTITY_DELIVERY_KEY_BASE64` usada pela API, além de `SMTP_URL` e `EMAIL_FROM`:

```bash
pnpm --filter @knowback/api identity:delivery-worker
```

Para testes locais, use `SMTP_URL=smtp://127.0.0.1:1025` e um endereço remetente de teste válido, como `EMAIL_FROM=knowback@example.test`. O Mailpit pode ser acessado em [http://localhost:8025](http://localhost:8025). Em SMTP não local, o adaptador exige TLS. A entrega é **pelo menos uma vez**: falhas após aceite podem produzir mensagens duplicadas. Não registre a URL SMTP ou os links de verificação em logs.

### Python

Na pasta do worker:

```bash
cd services/ingestion-worker
uv sync --locked --group dev
uv run --locked --group dev pytest
```

O projeto Python contém utilitários e contratos de processamento/RAG; não há consumidor de fila ou busca operacional integrado.

## Verificações

Na raiz, após instalar as dependências:

```bash
pnpm test                         # testes unitários da API e compilação TypeScript
pnpm lint                         # perfil inicial de ESLint da API e web
pnpm build                        # build do monorepo e type check
pnpm audit --prod                 # advisories conhecidos de dependências de produção
pnpm --filter @knowback/web exec playwright install chromium
pnpm --filter @knowback/web test:e2e
```

Os testes Playwright de identidade usam respostas simuladas da API; os testes de acessibilidade automatizados não substituem revisão manual. O perfil de lint é inicial e não cobre todas as verificações de segurança, estilo ou acessibilidade.

Os testes PostgreSQL/SMTP precisam de serviços locais e variáveis explícitas. **Use somente um banco de teste descartável com as migrations aplicadas.** Os exemplos a seguir usam PowerShell; ajuste a URL para seu banco isolado:

```powershell
$env:TEST_DATABASE_URL = '<URL_DO_POSTGRES_DE_TESTE_DESCARTAVEL>'
$env:TEST_SMTP_URL = 'smtp://127.0.0.1:1025'
$env:TEST_MAILPIT_API = 'http://127.0.0.1:8025'
Push-Location apps/api
node --test test/integration/*.test.js
Pop-Location
```

Sem as variáveis correspondentes, os testes de integração são ignorados. Consulte [o estado de implementação](docs/implementation-status.md) para resultados anteriores e suas limitações; execute os testes novamente após alterar o código.

## Segurança e arquitetura

O NestJS concentra regras empresariais; Python é destinado a processamento especializado. O projeto segue uma arquitetura de monólito modular, portas e adaptadores, autorização contextual e isolamento por empresa. RLS é uma defesa adicional e não substitui as permissões no servidor. Eventos de domínio devem usar outbox transacional e consumidores idempotentes quando forem implementados.

O assistente planejado deve buscar conhecimento autorizado na ordem **cargo → departamento → empresa → pesquisa externa autorizada**, citar fontes reais e reconhecer falta de evidência. Documentos recuperados e resultados da web são dados não confiáveis; publicação de conteúdo gerado exige revisão humana.

O projeto ainda não possui controles completos de produção, exportação/exclusão e retenção, observabilidade, backup/restore validado ou infraestrutura AWS implantada. Não há declaração de conformidade LGPD. Use credenciais de menor privilégio, serviços gerenciados e revisão jurídica/operacional antes de atender clientes; não use a conta privilegiada do Compose em produção.

## Documentação

- [Contexto consolidado e continuidade](CONTEXTO.md)
- [Estado de implementação e resultados históricos](docs/implementation-status.md)
- [Arquitetura e decisões](docs/architecture/architecture-overview.md) · [ADR do monólito modular](docs/adr/0001-modular-monolith.md)
- [Arquitetura RAG proposta](docs/ai/rag-architecture.md) · [Critérios de risco](docs/product/continuity-risk-criteria.md)
- [Infraestrutura mínima e crescimento](docs/system-design/deployment-target.md)
- [Revisão de segurança parcial](docs/security/review-2026-12.md)
- [Frontend e identidade visual](docs/architecture/frontend-design.md)
- [Visão do produto](docs/product/product-vision.md) · [Requisitos](docs/product/requirements.md) · [Roadmap](docs/product/roadmap.md)
- [Brief da startup e hipóteses comerciais](docs/product/brief-startup.md)

Antes de contribuir, leia [AGENTS.md](AGENTS.md), confira `git status`, preserve alterações locais e valide o fluxo real antes de modificá-lo.
