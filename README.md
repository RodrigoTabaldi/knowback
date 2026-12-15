# KnowBack

> **O conhecimento permanece, mesmo quando as pessoas vão embora.**

A KnowBack é uma plataforma B2B em desenvolvimento para ajudar empresas a preservar experiências, procedimentos e soluções do dia a dia. A visão do produto combina captura simples, revisão humana, pesquisa com fontes e transferência de conhecimento entre equipes.

> [!IMPORTANT]
> **Estado atual: protótipo parcial, não pronto para produção.** Há uma base de monorepo, uma API inicial, páginas iniciais de identidade, persistência PostgreSQL para fluxos limitados e componentes experimentais de IA/RAG. A experiência completa de base de conhecimento e assistente ainda não está integrada. Não utilize dados empresariais reais.

## Comece por aqui

| Se você quer... | Abra... |
| --- | --- |
| Entender a ideia, o público e as hipóteses de negócio | [Contexto do projeto](CONTEXTO.md) · [Brief da startup](docs/product/brief-startup.md) |
| Ver o que funciona e o que falta | [Status real da implementação](docs/implementation-status.md) |
| Encontrar código e entender cada pasta | [Guia de pastas e responsabilidades](arquivo.md) |
| Rodar o projeto localmente | [Primeiros passos](#1-prepare-o-ambiente) |
| Entender o desenho do sistema | [Arquitetura atual e alvo](#como-a-arquitetura-se-organiza) · [System Design](docs/system-design/high-level-design.md) |
| Contribuir sem perder decisões | [AGENTS.md](AGENTS.md) · [ADRs](docs/adr/) |

## O problema que queremos resolver

Quando alguém experiente sai, muda de função ou se afasta, parte do conhecimento pode ir junto: como resolver uma falha recorrente, qual procedimento foi aprovado ou quais etapas costumam ser esquecidas. As informações também podem ficar espalhadas entre mensagens, arquivos e pessoas.

A proposta da KnowBack é transformar essas experiências em uma memória empresarial consultável. A IA deve ajudar a organizar e encontrar o conhecimento, enquanto pessoas autorizadas revisam e aprovam o que se torna oficial. O sistema não deve inventar experiências empresariais nem servir para vigiar ou classificar individualmente os colaboradores.

### Como o produto deverá funcionar

1. **Registrar:** a pessoa descreve uma experiência, problema, solução ou procedimento.
2. **Organizar:** ferramentas de IA podem sugerir resumo, categoria e passos como rascunho.
3. **Revisar:** alguém autorizado confere e aprova o conteúdo.
4. **Encontrar:** colegas autorizados pesquisam a base ou consultam um assistente com referências.
5. **Manter atualizado:** feedback e revisões sinalizam quando uma solução precisa ser conferida.

Este fluxo descreve a visão do produto. Ele ainda não está completo no código.

## Como a arquitetura se organiza

Os diagramas abaixo foram criados para este repositório. O primeiro mostra as peças que existem hoje e seus limites; o segundo mostra uma direção de crescimento, **não uma infraestrutura já implantada**.

### Componentes que existem hoje

![Diagrama dos componentes atuais da KnowBack: Next.js, API NestJS, PostgreSQL local e componentes Python ainda não integrados ao fluxo completo](docs/diagrams/architecture-current.svg)

**Leitura do diagrama:** Next.js entrega a interface inicial; NestJS mantém os endpoints e regras que já foram conectados; PostgreSQL guarda dados dos fluxos limitados existentes. O projeto Python contém ferramentas e contratos de ingestão/RAG, mas não é atualmente um worker consumidor de fila. Os adaptadores de IA também não constituem um chat integrado.

### System Design de crescimento

![System Design alvo da KnowBack, com CDN e WAF, frontend, balanceador, réplicas NestJS, PostgreSQL, armazenamento S3, SQS e workers Python](docs/diagrams/system-design-target.svg)

**Leitura do diagrama:** eventos persistidos na outbox seriam publicados na fila; workers processariam arquivos e tarefas demoradas; API e workers poderiam escalar separadamente. PostgreSQL primário atende gravações e leituras sensíveis a permissão; réplicas são opcionais para leituras tolerantes a atraso. Essa topologia é uma proposta. Terraform, serviços AWS, réplicas, CDN/WAF e filas de domínio ainda não estão implantados.

### Balanceamento local e crescimento

Foi adicionado um laboratório separado com Nginx e duas instâncias da API, ambas conectadas ao mesmo PostgreSQL. É executável localmente; não é uma medição de capacidade nem um ambiente de produção.

![Topologia local com cliente, Nginx, duas APIs NestJS e um PostgreSQL primário compartilhado](docs/diagrams/local-scale.svg)

O desenho abaixo mostra como leituras, filas e cache poderiam crescer. As caixas tracejadas são **planejamento**, não serviços já conectados à aplicação.

![Arquitetura alvo com balanceador, réplicas de API, PostgreSQL primário, réplica de leitura, cache, outbox, SQS, DLQ e workers](docs/diagrams/scaling-target.svg)

O perfil opcional de mensageria inicia ElasticMQ, compatível com SQS, com fila e DLQ de teste; a API e os workers ainda não estão ligados a elas. Réplica de leitura, sharding de escrita, Redis e AWS também não foram implantados. O [guia de crescimento](docs/system-design/scaling.md) explica limites de consistência, conexões, segurança e testes necessários.

Para experimentar sem afetar o Compose padrão:

```bash
docker compose -f infrastructure/docker/compose.scale.yml up -d --build
curl http://127.0.0.1:8080/health
docker compose -f infrastructure/docker/compose.scale.yml --profile messaging up -d elasticmq
```

A identidade fica desligada por padrão. Para testar rotas autenticadas, configure `IDENTITY_ENABLED=true`, `WEB_ORIGIN` e duas chaves distintas conforme as instruções de identidade abaixo; compartilhe as mesmas chaves entre as réplicas e aplique as migrations uma única vez no banco de laboratório. O limite do pool por API é configurável com `DATABASE_POOL_MAX`. O laboratório não fornece TLS, alta disponibilidade do banco ou produção segura.

> **Regra de segurança:** todas as consultas empresariais precisam verificar usuário, associação ativa, tenant e permissão no servidor. RLS é uma camada adicional. Documentos recuperados e resultados externos são dados não confiáveis; conteúdo gerado por IA não é publicado sem revisão humana.

Detalhes: [visão da arquitetura](docs/architecture/architecture-overview.md) · [desenho de alto nível](docs/system-design/high-level-design.md) · [infraestrutura mínima e crescimento](docs/system-design/deployment-target.md) · [ADR do monólito modular](docs/adr/0001-modular-monolith.md).

## O que está implementado (e o que ainda não está)

### Base existente

- Monorepo com pnpm/Turborepo, frontend Next.js e API NestJS/Fastify.
- API com health check, readiness, Swagger e configuração opcional de identidade.
- Fluxos iniciais de cadastro, verificação por e-mail, sessão/revogação e criação autenticada de empresa, sujeitos a configuração.
- PostgreSQL e migrations para partes dos fluxos de identidade, organizações, trilhas e entrevistas.
- Frontend com landing page e telas iniciais de login/verificação/conta; não é ainda uma área de trabalho completa.
- Projeto Python com contratos e utilitários de ingestão/RAG; sem worker operacional conectado a SQS.
- Ambiente local em Docker Compose com PostgreSQL/pgvector, MinIO, ElasticMQ e Mailpit.
- Testes unitários, alguns testes PostgreSQL/SMTP e testes de navegador; consulte status e limitações antes de interpretar resultados.

### Ainda pendente para o produto principal

- Fluxo completo de conhecimento, incluindo edição, versionamento e visibilidades restritas. Há um fluxo inicial de texto com revisão, publicação e pesquisa lexical na empresa; um cenário local passou com navegador, API e PostgreSQL reais, conforme o status de implementação.
- Ingestão operacional de documentos, áudio e imagens, incluindo fila, processamento e reprocessamento.
- RAG conectado a fontes persistidas e autorizadas, com busca lexical/vetorial e citações verificadas.
- Chat com histórico persistente, streaming, controle de uso e pesquisa externa autorizada.
- Workspaces, permissões, convites e experiências completas de Learning, Continuity, Risk e Insights.
- Controles abrangentes de produção: observabilidade, recuperação testada, infraestrutura AWS e revisão de segurança ponta a ponta.

Consulte [docs/implementation-status.md](docs/implementation-status.md): documentação, interfaces isoladas e testes com dublês não significam que um fluxo esteja operacional de ponta a ponta.

## Tecnologias

| Parte | Tecnologia no repositório |
| --- | --- |
| Aplicação web | Next.js 15, React 19, TypeScript |
| API e regras empresariais | NestJS 11, Fastify, TypeScript |
| Banco de dados | PostgreSQL, MikroORM e migrations; pgvector disponível no Compose local |
| Processamento especializado | Python 3.12, Pydantic, OpenAI SDK e pytest |
| Serviços locais | Docker Compose: PostgreSQL, MinIO, ElasticMQ e Mailpit |
| Testes | `node:test`, pytest e Playwright |

Decisão atual: manter o backend empresarial em NestJS e usar Python para processamento especializado. A arquitetura é um monólito modular; não introduza microsserviços ou serviços pagos sem justificativa técnica e autorização.

## Executar localmente

### 1. Prepare o ambiente

Instale Node.js 22, pnpm 10.28.2, Docker Compose, Python 3.12 e [uv](https://docs.astral.sh/uv/). Na raiz do repositório:

```bash
pnpm install --frozen-lockfile
docker compose -f infrastructure/docker/compose.yml up -d postgres mailpit
```

O Compose usa credenciais locais de desenvolvimento e portas limitadas a `localhost`. Não reutilize essas credenciais fora do ambiente local.

### 2. Compile e prepare o banco local

PowerShell:

```powershell
$env:DATABASE_URL = 'postgresql://knowback:knowback@localhost:5432/knowback'
pnpm build
pnpm --filter @knowback/api migration:up
```

### 3. Inicie a API

```bash
pnpm --filter @knowback/api start
```

Por padrão, a API mínima fica em `http://localhost:3001`; a documentação Swagger fica em `/docs`. Para ativar rotas iniciais de identidade/organizações, configure no processo da API `IDENTITY_ENABLED=true`, `DATABASE_URL`, `WEB_ORIGIN` e as chaves de identidade indicadas na tabela abaixo. A prontidão retorna indisponível enquanto a identidade estiver desabilitada.

| Variável | Para que serve |
| --- | --- |
| `DATABASE_URL` | Conectar ao PostgreSQL. |
| `PORT` | Porta da API (padrão `3001`). |
| `IDENTITY_ENABLED` | Opt-in para registrar os módulos iniciais de identidade. |
| `WEB_ORIGIN` | Origem exata do navegador, por exemplo `http://localhost:3000`. |
| `IDENTITY_DELIVERY_KEY_BASE64` | Chave aleatória de 32 bytes para cifrar itens da outbox de e-mail. O worker usa a mesma chave. |
| `IDENTITY_RATE_LIMIT_KEY_BASE64` | Chave separada de 32 bytes para o limitador de identidade. |

Gere chaves com gerador criptográfico, mantenha-as fora do repositório e não as imprima em logs. Em ambientes existentes, preserve as chaves: trocar a chave de entrega impede decifrar itens já armazenados.

<details>
<summary>Gerar chaves novas para um ambiente local no PowerShell</summary>

Execute no terminal da API antes de iniciá-la:

```powershell
$deliveryBytes = [byte[]]::new(32)
[System.Security.Cryptography.RandomNumberGenerator]::Fill($deliveryBytes)
$env:IDENTITY_DELIVERY_KEY_BASE64 = [Convert]::ToBase64String($deliveryBytes)

$rateLimitBytes = [byte[]]::new(32)
[System.Security.Cryptography.RandomNumberGenerator]::Fill($rateLimitBytes)
$env:IDENTITY_RATE_LIMIT_KEY_BASE64 = [Convert]::ToBase64String($rateLimitBytes)

$env:IDENTITY_ENABLED = 'true'
$env:WEB_ORIGIN = 'http://localhost:3000'
pnpm --filter @knowback/api start
```

Para um ambiente já existente, reutilize as chaves guardadas com segurança em vez de gerar outras. O worker de e-mail precisa da mesma chave `IDENTITY_DELIVERY_KEY_BASE64` da API.

</details>

### 4. Inicie a interface web

Em outro terminal:

```powershell
$env:NEXT_PUBLIC_IDENTITY_ENABLED = 'true'
pnpm --filter @knowback/web dev
```

Acesse `http://localhost:3000`. O frontend usa o proxy Next.js para a API em `http://127.0.0.1:3001` por padrão (`API_INTERNAL_ORIGIN`). As telas disponíveis são iniciais; ainda não há workspace completo ou cadastro integral pela interface.

### 5. (Opcional) Rode o worker de e-mail local

Configure no processo do worker `DATABASE_URL`, `WEB_ORIGIN`, a mesma `IDENTITY_DELIVERY_KEY_BASE64` da API, `SMTP_URL=smtp://127.0.0.1:1025` e `EMAIL_FROM=knowback@example.test`, então:

```bash
pnpm --filter @knowback/api identity:delivery-worker
```

O Mailpit local fica em `http://localhost:8025`. A entrega é pelo menos uma vez; duplicatas são possíveis. Não registre URLs SMTP ou links de verificação.

Para servidores SMTP não locais, o adaptador exige TLS.

### 6. Rode o projeto Python

```bash
cd services/ingestion-worker
uv sync --locked --group dev
uv run --locked --group dev pytest
```

Esses testes exercitam o projeto Python isoladamente. Eles não validam uma ingestão, fila ou busca RAG integrada.

## Verificações

Na raiz do repositório:

```bash
pnpm test
pnpm lint
pnpm build
pnpm audit --prod
pnpm --filter @knowback/web exec playwright install chromium
pnpm --filter @knowback/web test:e2e
```

Para integração PostgreSQL/SMTP, use somente um banco descartável, isolado e com migrations aplicadas. Os testes ignoram esses casos quando as variáveis de teste não estão configuradas. Exemplo PowerShell:

```powershell
$env:TEST_DATABASE_URL = '<URL_DE_BANCO_DESCARTAVEL>'
$env:TEST_SMTP_URL = 'smtp://127.0.0.1:1025'
$env:TEST_MAILPIT_API = 'http://127.0.0.1:8025'
Push-Location apps/api
node --test test/integration/*.test.js
Pop-Location
```

Para operação da outbox de verificação, um operador com acesso apropriado ao banco pode executar `pnpm --filter @knowback/api identity:outbox status` para contagens, `pnpm --filter @knowback/api identity:outbox list` para listar até 100 itens esgotados sem revelar conteúdo e `pnpm --filter @knowback/api identity:outbox retry <id>` para reagendar um item esgotado com menos de 23 horas. O worker deve estar em execução para entregá-lo. Itens antigos não são reativados, pois o link pode ter expirado; reenvio de verificação ainda não está implementado. Os comandos não substituem alertas ou monitoramento.

Os E2E comuns simulam respostas HTTP. Para reproduzir o cenário integrado local em um banco **descartável e vazio**, inicie PostgreSQL/pgvector e Mailpit isolados nas portas 55432, 11025 e 18025, compile a API, aplique migrations nesse banco e execute `node apps/web/tests/run-real-integration.cjs` na raiz. O teste inicia a API e o worker localmente, cria dados fictícios e usa Chromium desktop; requer também a instalação prévia do navegador Playwright. O endereço e as credenciais locais de teste esperados estão no script. Não aponte esse teste para bancos de desenvolvimento existentes ou produção. O cadastro é feito por API porque ainda não há formulário de cadastro. Consulte o [status de implementação](docs/implementation-status.md) para resultados e limitações; o cenário não valida provedores de IA nem substitui testes independentes de RLS.

## Estrutura do repositório

```text
apps/api/                    API NestJS/Fastify, módulos e migrations
apps/web/                    Aplicação Next.js
services/ingestion-worker/   Projeto Python de ingestão/RAG (não integrado como worker)
infrastructure/docker/       Serviços locais de desenvolvimento
docs/                        Produto, arquitetura, segurança e implementação
docs/diagrams/               Diagramas SVG incluídos neste README
CONTEXTO.md                  Ideia, regras, funcionalidades e continuidade
arquivo.md                   Mapa didático de pastas e responsabilidades
AGENTS.md                    Instruções de trabalho para agentes e contribuidores
```

## Próximas prioridades

1. Validar identidade e autorização em fluxos integrados com PostgreSQL e múltiplos usuários/tenants.
2. Implementar conhecimento persistido, publicação revisada e auditoria.
3. Conectar ingestão assíncrona e busca autorizada com fontes e versões verificáveis.
4. Integrar conversas, SSE, citações, limites de uso e pesquisa externa autorizada.
5. Só então avançar as experiências Learning, Continuity, Risk e Insights sobre dados reais.

## Documentação do projeto

- [CONTEXTO.md — ideia de negócio, regras, funcionalidades, decisões e estado](CONTEXTO.md)
- [Status de implementação](docs/implementation-status.md)
- [Visão do produto](docs/product/product-vision.md) · [requisitos](docs/product/requirements.md) · [roadmap](docs/product/roadmap.md)
- [Arquitetura](docs/architecture/architecture-overview.md) · [System Design alto nível](docs/system-design/high-level-design.md) · [System Design detalhado](docs/system-design/low-level-design.md)
- [Alvo de implantação](docs/system-design/deployment-target.md) · [arquitetura RAG proposta](docs/ai/rag-architecture.md)
- [Threat model](docs/security/threat-model.md) · [revisão de segurança](docs/security/review-2026-12.md)
- [Decisões arquiteturais (ADRs)](docs/adr/) · [design frontend](docs/architecture/frontend-design.md)

- [Identidade visual e manual oficial](docs/architecture/brand-identity.md) - [PDF do manual](docs/brand/Manual%20de%20Identidade%20Visual%20-%20KnowBack.pdf)

---

**KnowBack — O conhecimento permanece, mesmo quando as pessoas vão embora.**
