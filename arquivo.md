# Guia de pastas e responsabilidades

Este guia ajuda a localizar código, documentação e verificações da KnowBack. Ele descreve a estrutura observada no repositório, não uma promessa de que todos os módulos do produto estão completos.

> **Como interpretar:** pastas de domínio podem conter regras isoladas, contratos ou infraestrutura parcial. Para saber se um fluxo está conectado de ponta a ponta, consulte [`docs/implementation-status.md`](docs/implementation-status.md) e confira controller, persistência, permissões, interface e testes.

## Mapa rápido

```text
knowback/
├── apps/
│   ├── api/                 Backend NestJS/Fastify
│   └── web/                 Frontend Next.js
├── services/
│   └── ingestion-worker/    Ferramentas Python de ingestão/RAG (preparatórias)
├── packages/                Espaço reservado a bibliotecas compartilhadas
├── infrastructure/docker/   Serviços locais de desenvolvimento
├── docs/                     Produto, arquitetura, segurança e operação
├── .github/workflows/        Automação de CI
├── CONTEXTO.md               Visão do produto, regras e continuidade
├── README.md                 Apresentação e execução local
└── arquivo.md                Este mapa do repositório
```

## Raiz do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `apps/` | Aplicações que podem ser executadas: API e frontend. |
| `services/` | Processamento especializado separado da API, atualmente o projeto Python de ingestão. |
| `packages/` | Local planejado para contratos, configuração, cliente de API e UI compartilhados. Hoje os diretórios contêm apenas `.gitkeep`; não há bibliotecas implementadas neles. |
| `infrastructure/` | Definições de serviços locais e infraestrutura do projeto. O que existe hoje é Docker Compose de desenvolvimento, não implantação AWS. |
| `docs/` | Documentação de produto, decisões, desenho técnico, segurança e estado real. |
| `.github/workflows/` | Workflows do GitHub Actions. Existe um workflow inicial de CI; sua existência não prova que uma execução remota passou. |
| `scripts/` | Espaço reservado para automações auxiliares; atualmente contém somente `.gitkeep`. |
| `tests/` | Espaço reservado para testes no nível do monorepo; atualmente contém somente `.gitkeep`. Os testes estão junto às aplicações e ao worker. |
| `AGENTS.md` | Instruções permanentes de engenharia para agentes e contribuidores. |
| `CONTEXTO.md` | Documento de continuidade: negócio, regras, funcionalidades, arquitetura, decisões e status resumido. |
| `README.md` | Entrada didática para entender o projeto e executar o ambiente local. |
| `pnpm-workspace.yaml` | Define os diretórios de workspace do pnpm. |
| `turbo.json` | Configura tarefas do Turborepo. |
| `package.json` e `pnpm-lock.yaml` | Scripts da raiz, versões e lockfile das dependências JavaScript. |
| `.turbo/`, `node_modules/`, `.venv/` | Artefatos locais de cache/dependências/ambiente Python; não são código-fonte do produto. |

## Aplicações

### `apps/api/` — backend empresarial

API em NestJS com adaptador Fastify. Regras empresariais e autorização devem permanecer no backend. A aplicação inclui migrations MikroORM e testes Node.

| Caminho | Responsabilidade atual |
| --- | --- |
| `apps/api/src/main.ts` | Inicialização da API, health checks, Swagger e registro de módulos conforme configuração. |
| `apps/api/src/health.ts` | Endpoints de saúde e prontidão. Readiness atual não garante que todos os recursos de produto estejam operacionais. |
| `apps/api/src/feature-config.ts`, `feature-module.ts` | Ativação/configuração explícita de funcionalidades. |
| `apps/api/src/identity/` | Domínio de identidade, casos de uso e adaptadores para senha, sessão, PostgreSQL, rate limit e entrega de e-mail. Parcial; veja status para rotas/fluxos cobertos. |
| `apps/api/src/identity-controller.ts`, `identity-runtime.ts` | Rotas e composição/configuração do módulo de identidade. |
| `apps/api/src/identity-delivery-worker.ts` | Processo separado que entrega itens da outbox de verificação por SMTP. |
| `apps/api/src/organizations/` | Regras de autorização/catálogo e adaptadores para criação de organização e transação tenant. Não representa gestão empresarial completa. |
| `apps/api/src/learning/` | Regra de domínio inicial para trilhas e adaptador PostgreSQL de parte do modelo. |
| `apps/api/src/continuity/` | Regras de domínio de entrevista e persistência PostgreSQL inicial. |
| `apps/api/src/learning-continuity-controller.ts` | Rotas iniciais de trilhas e entrevistas; não há experiência completa de etapas, progresso, IA e revisão. |
| `apps/api/src/knowledge/` | Regras isoladas de workflow e visibilidade de conhecimento. Ainda não é uma base CRUD/publicação conectada de ponta a ponta. |
| `apps/api/src/assistant/` | Contratos, políticas e adaptadores iniciais para prompts, citações, recuperação autorizada, SSE, OpenAI e Brave. Não há chat/RAG completo conectado à aplicação. |
| `apps/api/src/risk/` | Cálculo de risco de continuidade determinístico inicial, sem dashboard integrado a dados empresariais. |
| `apps/api/src/migrations/` | Migrações versionadas do banco, aplicadas pelo runner `migrate.ts`. |
| `apps/api/src/security-headers.ts` | Cabeçalhos HTTP de segurança. Não substitui revisão abrangente de segurança. |
| `apps/api/src/migrate.ts` | Inicialização do runner de migrations. |
| `apps/api/test/` | Testes unitários e testes de integração de API, identidade, políticas, PostgreSQL/RLS e SMTP. Alguns dependem de serviços e variáveis de teste. |
| `apps/api/package.json` | Comandos de build, testes, lint, migrations e worker de entrega de e-mail da API. |

### `apps/web/` — frontend

Aplicação Next.js/React com estilos próprios, textos em português e fluxos iniciais. Não há ainda uma área completa de colaborador/administrador.

| Caminho | Responsabilidade atual |
| --- | --- |
| `apps/web/app/page.tsx` | Landing page pública. |
| `apps/web/app/layout.tsx` | Layout raiz, fontes/metadados e estilos globais. |
| `apps/web/app/entrar/` | Página e formulário inicial de login. |
| `apps/web/app/verify-email/` | Página de confirmação por token de e-mail. |
| `apps/web/app/area/` | Área inicial da conta e criação de organização; não é o workspace completo. |
| `apps/web/app/styles.css`, `theme.css`, `reference-style.css`, `auth.css` | Estilos globais, temas, identidade visual e autenticação. |
| `apps/web/app/text.ts` | Textos compartilhados das telas atuais; não equivale a uma solução i18n completa. |
| `apps/web/app/theme-toggle.tsx` | Controle de tema nas telas cobertas. |
| `apps/web/tests/` | Testes Playwright de páginas existentes; alguns simulam respostas da API. |
| `apps/web/next.config.ts` | Configuração do Next.js e proxy para a API. |
| `apps/web/playwright.config.ts` | Configuração dos testes de navegador. |

## Processamento Python

### `services/ingestion-worker/`

Projeto Python 3.12 com Pydantic, SDK OpenAI e pytest. Apesar do nome, no estado atual é uma biblioteca de utilitários/contratos; **não consome SQS nem funciona como worker de produção integrado**.

| Caminho | Responsabilidade atual |
| --- | --- |
| `src/ingestion_worker/ports.py` | Interfaces/contratos para etapas de ingestão e recuperação. |
| `events.py` | Contratos e validação de eventos de processamento. |
| `metadata.py` | Metadados para documentos/chunks de conhecimento. |
| `indexing.py` | Preparação de chunks/embeddings para indexação, delegada a uma porta. |
| `retrieval.py` | Funções de recuperação/fusão de resultados já fornecidos; não executa pesquisa PostgreSQL. |
| `openai_embeddings.py` | Adaptador de embeddings; requer autorização e configuração corretas no futuro chamador. |
| `evaluation.py` | Métricas/funções de avaliação, sem benchmark de qualidade operacional. |
| `tests/` | Testes pytest dos contratos e utilitários do pacote. |
| `pyproject.toml`, `uv.lock` | Dependências, grupos de desenvolvimento e lockfile Python. |

## Infraestrutura local

### `infrastructure/docker/`

| Caminho | Responsabilidade |
| --- | --- |
| `compose.yml` | Serviços locais: PostgreSQL/pgvector, MinIO, ElasticMQ e Mailpit. Não provisiona AWS e não é configuração de produção. |
| `init.sql` | Inicialização do PostgreSQL local, incluindo extensões/configuração necessárias ao ambiente de desenvolvimento. |

Terraform, ECS/Fargate, RDS, S3/SQS gerenciados, CloudFront/WAF e ambientes AWS ainda não estão implementados. Consulte [`docs/system-design/deployment-target.md`](docs/system-design/deployment-target.md) para a topologia proposta.

## Documentação (`docs/`)

| Pasta/arquivo | Conteúdo |
| --- | --- |
| `docs/product/` | Visão de produto, requisitos, roadmap, MVP, brief de negócio e critérios de risco. Hipóteses comerciais não são funcionalidades implementadas. |
| `docs/architecture/` | Visão arquitetural e decisões de frontend/design. |
| `docs/system-design/` | Diagramas e descrições de sistema atual/alvo, deployment mínimo e crescimento. Alvos não indicam recursos implantados. |
| `docs/ai/` | Arquitetura RAG proposta, suas etapas e limitações atuais. |
| `docs/knowledge/` | Fluxo esperado para criação/revisão/publicação do conhecimento. |
| `docs/database/` | Diagrama e notas de modelo de dados. |
| `docs/security/` | Threat model e revisões de segurança registradas. Revisões são datadas e parciais, salvo indicação explícita em contrário. |
| `docs/adr/` | Architecture Decision Records: motivos e consequências de decisões técnicas. |
| `docs/diagrams/` | SVGs incluídos no README: arquitetura observada e system design alvo. |
| `docs/implementation-status.md` | Fonte de consulta para o que foi verificado, resultados, pendências, bloqueios e próximos passos. |

## Automação e configuração

- `.github/workflows/ci.yml`: CI inicial para instalar dependências, rodar verificações, testes, migrations em banco descartável e build. Consulte execuções do GitHub antes de afirmar que o pipeline remoto passou.
- `.env.example`: referência de configuração, se presente; confira nomes e comentários antes de copiar. Arquivos `.env` e credenciais nunca devem ser commitados.
- `eslint.config.mjs`: configuração inicial de lint.
- `apps/api/tsconfig.json`, `apps/web/tsconfig.json`: configuração TypeScript por aplicação.

## Orientação para alterar o projeto

1. Leia [`AGENTS.md`](AGENTS.md), este guia e o status do módulo relevante.
2. Confira `git status` e preserve alterações que já estavam no diretório.
3. Siga o fluxo existente: regra de negócio em NestJS; Python apenas para processamento especializado.
4. Faça autorização contextual no servidor em toda operação empresarial. Tenant/RLS não substituem permissões por usuário.
5. Não chame uma porta, mock, tela ou migration isolada de funcionalidade completa.
6. Rode as verificações adequadas e registre resultados reais, incluindo testes que não puderam rodar.
7. Atualize o status e a documentação quando alterar comportamento ou decisão.

Veja também o [README](README.md) para executar o ambiente e o [CONTEXTO](CONTEXTO.md) para a ideia de negócio, regras e features planejadas.
