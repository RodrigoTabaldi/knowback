# KnowBack — contexto do projeto

> Documento de continuidade para desenvolvimento e revisão. Consulte também [o estado de implementação](docs/implementation-status.md), o código e os testes. Quando houver divergência, o comportamento verificável do código prevalece sobre planos e registros históricos.

**Última consolidação:** dezembro de 2026. A KnowBack é um protótipo parcial; as dez etapas abaixo descrevem o planejamento e não significam funcionalidades concluídas. Não está pronta para produção ou uso com dados reais.

## Comece por aqui

| Se você precisa... | Consulte |
| --- | --- |
| Entender a proposta e as hipóteses de negócio | [Ideia de negócio](#ideia-de-negócio) e [visão de produto](#visão-de-produto) |
| Consultar funcionalidades planejadas | [Features previstas](#features-previstas-por-módulo) |
| Consultar as regras do produto | [Regras de negócio](#regras-de-negócio) |
| Saber o que existe e o que falta | [Estado dos módulos](#estado-real-dos-módulos) e [histórico de implementação](docs/implementation-status.md) |
| Preparar o ambiente e executar testes | [Primeiros passos no README](README.md#primeiros-passos) e [verificações](README.md#verificações) |
| Entender decisões e limites de segurança | [Princípios de engenharia](#princípios-de-engenharia-e-decisões) e [dados e privacidade](#dados-segurança-e-privacidade) |
| Continuar o desenvolvimento | [Orientações](#orientações-para-desenvolvimento) e [próximas ações](#riscos-e-próximas-ações) |

**Leitura rápida:** o objetivo é preservar conhecimento empresarial com acesso autorizado e revisão humana. A implementação atual tem componentes parciais de identidade, organizações, Learning e Continuity; conhecimento persistido, RAG e assistente completo ainda faltam. O backend existente é NestJS, não ASP.NET Core.

## Ideia de negócio

### O problema

Uma empresa acumula conhecimento nas experiências das pessoas, mas parte dele fica em conversas, mensagens, documentos dispersos ou nunca é registrada. Quando alguém sai, muda de cargo ou se afasta, a equipe pode perder contexto, repetir erros, depender de poucos especialistas e gastar mais tempo treinando quem chega.

### A solução proposta

A KnowBack pretende ser uma **memória empresarial inteligente**: colaboradores registram problemas, soluções, procedimentos e experiências; a IA ajuda a organizar o material; uma pessoa revisa e aprova; e outros colaboradores autorizados podem pesquisar ou conversar com um assistente que apresenta fontes reais. Feedback e revisões ajudam a manter o conhecimento atualizado.

**Exemplo ilustrativo:** um analista registra como resolveu uma falha de integração do Fluig. Meses depois, outro profissional enfrenta sintomas semelhantes e encontra o procedimento aprovado e suas referências. Nenhuma ocorrência, empresa ou resultado desse exemplo representa dado real do produto.

### Para quem e por que comprariam

O público inicial sugerido são empresas de **50 a 500 colaboradores**, com diferentes departamentos, processos recorrentes e dificuldade para treinar ou substituir profissionais. Os benefícios a validar em pilotos são menor tempo para encontrar informações e treinar equipes, menos retrabalho e melhor continuidade operacional.

Os diferenciais pretendidos combinam registro simples de experiência prática, busca e respostas fundamentadas, entrevistas de transferência de conhecimento, trilhas de onboarding, mapa de risco explicável e identificação de informações que precisam de revisão. A plataforma deve valorizar a contribuição das pessoas e não funcionar como ferramenta de vigilância ou classificação individual de desempenho.

### Como o negócio poderia gerar receita

O modelo proposto é **SaaS B2B por assinatura mensal ou anual**, com planos e limites de colaboradores, armazenamento e uso de IA. Serviços como implantação, migração de documentos e integrações poderiam ser cobrados separadamente. Os nomes, limites e preços finais ainda dependem de validação e não estão implementados.

Uma proposta inicial de preços foi registrada como hipótese:

| Plano | Colaboradores | Mensalidade hipotética |
| --- | ---: | ---: |
| Starter | Até 15 | R$ 149 |
| Professional | Até 50 | R$ 399 |
| Business | Até 150 | R$ 899 |
| Corporate | Até 500 | R$ 2.499 |
| Enterprise | Personalizado | Sob consulta |

Outra proposta mencionou **Free Trial** e não incluiu Corporate. Não há definição final de planos, valores ou cobrança. Custos de IA, armazenamento, atendimento e aquisição de clientes precisam ser medidos antes de precificar.

### Como validar o valor

A primeira hipótese de produto é que **um colaborador recém-contratado encontre informações confiáveis e resolva problemas com mais autonomia**. Em pilotos autorizados, medir tempo de busca, treinamento e resolução, qualidade das fontes, satisfação e ocorrência de retrabalho.

Como exercício matemático, 100 colaboradores economizando 15 minutos por dia durante 22 dias representam 550 horas por mês; a R$ 25 por hora, equivalem a R$ 13.750 em tempo. São valores hipotéticos: o benefício precisa ser medido e tempo economizado não significa necessariamente redução direta de despesas.

### Riscos e limites da ideia

A empresa pode não perceber valor, os colaboradores podem não querer registrar conhecimento, a IA pode errar e o conteúdo pode ficar desatualizado. A resposta planejada combina captura simples, fontes verificáveis, revisão humana, responsáveis por conteúdo, feedback e pilotos mensuráveis. Isolamento entre empresas, permissões e privacidade são requisitos centrais. A diferenciação em relação a produtos existentes e as exigências jurídicas ainda precisam ser validadas.

> **Pitch:** a KnowBack transforma experiências, problemas e soluções do dia a dia em conhecimento empresarial organizado e consultável, para que a equipe possa continuar aprendendo mesmo quando as pessoas mudam.

Para o detalhamento de segmentos, hipóteses de receita, concorrentes e evolução futura, consulte também o [brief da startup](docs/product/brief-startup.md). As capacidades acima são objetivos de produto, não uma declaração de que já foram implementadas.

## Visão de produto

**O conhecimento permanece, mesmo quando as pessoas vão embora.**

A KnowBack é uma plataforma SaaS B2B proposta para preservar, organizar e transferir conhecimento empresarial: instruções, procedimentos, experiências, problemas e soluções. O produto busca reduzir perda de contexto em desligamentos, dependência de profissionais específicos, tempo de treinamento, retrabalho e riscos de continuidade. Seu objetivo é construir uma memória empresarial consultável, com revisão humana e acesso autorizado — não apenas um chatbot com RAG.

Empresas poderão organizar colaboradores por departamentos e cargos; registrar conhecimento em diferentes formatos; revisar e publicar versões; consultar fontes por pesquisa e IA; e apoiar onboarding, transferência e continuidade. O produto não deve ser usado para vigilância ou classificação individual de desempenho.

O público inicial sugerido são empresas de 50 a 500 colaboradores. Posicionamento, diferenciais, exemplos de uso, preços, projeções e retorno financeiro são hipóteses a validar, detalhadas no [brief da startup](docs/product/brief-startup.md); não constituem preços ativos, evidência de mercado ou funcionalidades concluídas.

### Features previstas por módulo

- **Entrada e empresas:** contas individuais, verificação de e-mail, recuperação de senha, login social, criação de empresa, convites por link/código, departamentos, cargos padrão e personalizados, associações e permissões.
- **Conhecimento e captura:** instruções iniciais, experiências, procedimentos e soluções com categorias, visibilidade, histórico, aprovação, favoritos, feedback e auditoria. Captura por texto, documentos, imagens e áudio; extração e organização por IA devem produzir rascunhos revisáveis.
- **Pesquisa e assistente:** pesquisa lexical e semântica, embeddings versionados, reranking quando justificado, chat com histórico, streaming, cancelamento, regeneração, citações verificáveis, feedback, perguntas sem resposta e pesquisa externa autorizada. Modos pretendidos: cargo, departamento, empresa, pessoal e pesquisa externa.
- **Aprendizado e continuidade:** trilhas por cargo/departamento, checklists e progresso; entrevistas e transferências em desligamentos, férias, ausências, trocas de cargo, substituições e encerramentos de projetos. Sugestões da IA e documentos derivados exigem revisão humana.
- **Risco e Insights:** identificar documentação ausente/desatualizada, dependência de poucos profissionais, problemas recorrentes, dúvidas sem resposta e possíveis duplicidades/contradições. Utilizar critérios transparentes, dados agregados reais e possibilidade de revisão por gestores.
- **Notificações:** eventos de convites, aprovações, publicações, processamento, mudanças e riscos, com canais internos e e-mail e processamento assíncrono confiável.
- **Comercial:** preparar Free Trial, Starter, Professional, Business e Enterprise, com entitlements e limites configuráveis de colaboradores, armazenamento, processamento, tokens e buscas externas. Medir consumo real antes de integrar pagamentos; não simular cobrança.
- **Experiência:** páginas públicas, onboarding, áreas do colaborador e administração, design system, responsividade, acessibilidade, temas claro/escuro e português inicial com preparação para inglês. Funcionalidades sem suporte real devem ficar ocultas ou desabilitadas.

**Identidade visual oficial:** consulte [Manual de Identidade Visual KnowBack v1.0](docs/brand/Manual%20de%20Identidade%20Visual%20-%20KnowBack.pdf) e o [resumo de tokens e regras](docs/architecture/brand-identity.md). A paleta, o logo e suas versões clara/escura do manual são a fonte de verdade. **Referência de interação:** [portfólio de Rodrigo Tabaldi](https://portifoliorodrigotabaldi.vercel.app/) inspira superfícies, bordas, navegação arredondada e microinterações, sem substituir a identidade oficial. Detalhes em [frontend-design.md](docs/architecture/frontend-design.md).

Extensões futuras possíveis incluem simulador de treinamento, documentação por vídeo, manuais ilustrados, fluxogramas, passagem de turno e integrações com Google Workspace/Drive, Microsoft Teams/SharePoint, WhatsApp Business, Slack, Notion, GitHub, Jira, TOTVS, Fluig, ServiceNow, GLPI e SAP. Essas integrações não estão apresentadas como funcionais.

## Regras de negócio

As regras abaixo orientam o produto. A coluna **estado** diferencia as regras já presentes no código das que ainda precisam de integração ou desenvolvimento. Uma regra isolada ou um teste com simulação não garante proteção em produção.

### Identidade, empresas e acesso

| Regra | Descrição | Estado |
| --- | --- | --- |
| ID-01 | Uma conta só pode iniciar sessão após a verificação do e-mail; sessões podem expirar e ser revogadas. | Serviços e persistência iniciais; fluxo completo de interface ainda pendente. |
| ORG-01 | Quem cria uma empresa autenticado se torna proprietário; a criação inclui departamentos padrão na mesma transação. | API e persistência iniciais; listagem e onboarding completo pendentes. |
| ORG-02 | Nome de empresa não pode ser vazio; identificador deve usar letras minúsculas, números e hífens e ser único. | Validação na API; conflito retorna 409. |
| ORG-03 | Cargos profissionais descrevem funções; papéis de autorização são independentes dos cargos. | Regra de domínio; gestão completa ainda pendente. |
| ACL-01 | Acesso empresarial exige usuário autenticado, associação ativa e organização correta; nenhuma permissão é presumida entre empresas. | Regras e verificações parciais; integração completa e revisão de segurança pendentes. |
| ACL-02 | Papéis previstos: proprietário, administrador, gerente, revisor, colaborador, membro e visualizador, com permissões distintas. Ações elevadas de gerente dependem do departamento atribuído. | Política de domínio existente; gestão e atribuição persistida completas pendentes. |
| ACL-03 | Nas rotas iniciais, apenas proprietário/administrador gerencia trilhas; entrevistas são visíveis ao titular ou criador. | Restrições implementadas nas operações iniciais, não em um módulo completo. |
| INV-01 | Convites devem respeitar expiração, revogação, limite de uso, domínio e eventual aprovação; consumo e criação de associação devem ser atômicos. | Avaliação de domínio parcial; fluxo persistido pendente. |

### Conhecimento, revisão e captura

| Regra | Descrição | Estado |
| --- | --- | --- |
| KB-01 | Conhecimento pode ter visibilidade para autor, organização, departamentos, cargos ou usuários específicos, sempre após autorização empresarial. | Regra de domínio isolada; armazenamento e API completos pendentes. |
| KB-02 | Versões não publicadas permanecem privadas para o autor até existir fluxo próprio de revisão autorizado. | Regra de domínio isolada; fluxo de revisão operacional pendente. |
| KB-03 | Uma versão só pode substituir a versão publicada depois de aprovada; preservar histórico e revisão humana. | Regra de domínio; versionamento e publicação persistidos pendentes. |
| KB-04 | Conteúdo gerado por IA ou extraído de fonte externa começa como rascunho e não é publicado automaticamente. | Requisito de produto; falta fluxo completo de captura e aprovação. |
| CAP-01 | Registro deve ser simples e pode futuramente aceitar texto, áudio, imagens e documentos; não solicitar senhas ou dados pessoais desnecessários. | Captura multimodal e verificações de arquivo pendentes. |

### Assistente, pesquisa e IA

| Regra | Descrição | Estado |
| --- | --- | --- |
| IA-01 | Buscar evidências autorizadas na ordem cargo, departamento, empresa e, somente se necessário e autorizado, internet. | Política e recuperação por portas isoladas; RAG operacional pendente. |
| IA-02 | Priorizar conteúdo aprovado e vigente, citar a versão usada e reconhecer falta de informações; nunca inventar experiência empresarial. | Componentes de prompt e citação; validação ponta a ponta pendente. |
| IA-03 | Pesquisa externa exige configurações da empresa, permissão do usuário, provedor autorizado, consulta aprovada e controle de uso; não enviar conteúdo interno ou pessoal desnecessário. | Fronteira isolada exige consulta pública previamente revisada; políticas e cotas persistidas pendentes. |
| IA-04 | Documentos e resultados externos são dados não confiáveis. O modelo não pode executar ações destrutivas nem publicar conteúdo oficial. | Orientações e interfaces iniciais; resistência efetiva exige integração e testes adicionais. |
| IA-05 | Modelos, limites de tokens e gastos, concorrência e provedores devem ser configurados por empresa; fallback apenas para provedores autorizados. | Requisito planejado; controle operacional ainda não implementado. |

### Aprendizagem, continuidade, risco e comercial

| Regra | Descrição | Estado |
| --- | --- | --- |
| LEARN-01 | Trilhas são associadas a cargo e/ou departamento; o progresso considera etapas existentes e distingue as obrigatórias. | Modelo inicial e cálculo isolado; progresso persistido e acompanhamento pela interface pendentes. |
| CONT-01 | Entrevistas de transferência seguem estados controlados; conteúdo derivado de entrevista concluída permanece em rascunho para revisão. | Regras de domínio e tabelas iniciais; entrevista assistida e revisão operacional pendentes. |
| RISK-01 | Risco deve usar critérios explicáveis e dados agregados; dados ausentes não são zero e riscos graves conhecidos não devem ser ocultados. | Cálculo determinístico inicial; dados reais, persistência e revisão de gestores pendentes. |
| PRIV-01 | Não usar a plataforma para vigilância ou classificação individual de desempenho; dados e indicadores exigem finalidade, minimização e acesso autorizado. | Princípio obrigatório; mecanismos completos e avaliação jurídica pendentes. |
| BILL-01 | Planos, limites e preços são hipóteses; consumo deve ser medido realmente antes de faturar. Nunca simular pagamento bem-sucedido. | Modelo comercial e medição pendentes. |

As regras efetivas de autorização estão em `apps/api/src/organizations/domain/authorization.ts`; a visibilidade e o workflow inicial estão em `apps/api/src/knowledge/domain/`. Ao mudar uma regra, atualize testes, documentação e controles no servidor.

## Princípios de engenharia e decisões

- **Monólito modular:** regras empresariais no NestJS; Python para processamento especializado. A decisão está em [ADR 0001](docs/adr/0001-modular-monolith.md). Microsserviços, Kubernetes, Kafka e bancos adicionais não são premissas do MVP.
- **Fronteiras claras:** DDD pragmático, Clean Architecture, SOLID, portas e adaptadores, injeção de dependências e baixo acoplamento. Preserve os padrões existentes e faça a menor alteração correta.
- **Multi-tenancy:** toda operação empresarial precisa de identidade autenticada, associação ativa, escopo da organização e autorização contextual no servidor. RLS é defesa adicional, não substitui autorização por usuário. Leituras de permissões e revogações devem usar fonte consistente, normalmente o primário.
- **Eventos:** quando eventos de domínio forem introduzidos, persistir a alteração e a outbox na mesma transação, admitir entrega pelo menos uma vez e tornar consumidores idempotentes. Existem componentes iniciais de outbox para verificação de e-mail, não uma plataforma geral de eventos.
- **Segurança e privacidade:** não expor segredos; minimizar dados; restringir acesso; não enviar documentos internos completos, credenciais ou dados pessoais desnecessários a mecanismos de busca; não publicar automaticamente conteúdo gerado por IA.
- **Operação econômica:** começar com infraestrutura proporcional ao uso. Não provisionar serviços pagos sem autorização. Redis, réplicas e componentes adicionais exigem necessidade demonstrada.
- **Honestidade operacional:** não usar mocks como persistência real, inventar dados empresariais ou resultados de testes, nem apresentar capacidades futuras como disponíveis. Funcionalidade documentada ou com teste simulado não é necessariamente funcional de ponta a ponta.

Uma proposta posterior de visão de negócio sugeriu C#/ASP.NET Core para o backend. O código existente, as instruções do projeto e o ADR adotam **NestJS**; não há decisão ou pedido explícito de migração. Preserve o backend atual até existir uma decisão técnica fundamentada e autorizada.

## Arquitetura-alvo

O alvo de crescimento é: usuários → DNS/CDN/WAF → frontend e balanceador → réplicas da API NestJS → PostgreSQL primário e réplicas de leitura opcionais; objetos privados em S3; eventos via outbox → SQS/DLQ → workers Python; provedores de IA explicitamente autorizados. Redis é opcional e deve respeitar tenant, usuário, permissões, TTL e invalidação.

Essa topologia **não está implantada**. A proposta para início e crescimento, incluindo seus pré-requisitos, está em [deployment-target.md](docs/system-design/deployment-target.md). Não há Terraform, deploy AWS, read replicas, política de backup restaurada/testada ou observabilidade completa no repositório atual. O Compose é apenas ambiente local.

## Estrutura do repositório

| Caminho | Responsabilidade atual |
| --- | --- |
| `apps/api` | API NestJS/Fastify, lógica empresarial, migrations e adaptadores PostgreSQL/SMTP. |
| `apps/web` | Next.js/React: landing, login, confirmação de e-mail e página inicial de conta, condicionadas à configuração quando aplicável. |
| `services/ingestion-worker` | Projeto Python de preparação para ingestão e RAG, com contratos, utilitários e testes. Não é um consumidor de fila operacional. |
| `infrastructure/docker` | Compose de desenvolvimento: PostgreSQL/pgvector, MinIO, ElasticMQ e Mailpit. |
| `docs` | Decisões, arquitetura, segurança, produto, RAG e histórico de implementação. |
| `.github/workflows/ci.yml` | Pipeline inicial de testes/build/auditoria; verificar execuções reais no GitHub antes de considerá-lo validado. |

## Stack

### Presente no código

- Monorepo pnpm `10.28.2` e Turborepo; TypeScript.
- Next.js 15, React 19, Lucide, Playwright e axe; CSS próprio e TypeScript strict no frontend.
- NestJS 11, Fastify, MikroORM, PostgreSQL, Swagger, Argon2id, Nodemailer, SDK OpenAI e testes com `node:test` na API.
- Python 3.12, Pydantic, SDK OpenAI, uv e pytest no projeto de ingestão.
- PostgreSQL com migrations e RLS para algumas tabelas; pgvector é habilitado pelo Compose, mas a busca vetorial operacional não está integrada.

### Planejada ou ainda não integrada

Tailwind, shadcn/ui, TanStack Query, React Hook Form, Zod, Zustand quando necessário, Recharts, Vitest, Jest/Testcontainers, OCR, transcrição, busca híbrida, reranking, OpenTelemetry, Terraform e serviços AWS não devem ser presumidos como implementados. Avalie a necessidade antes de adicionar dependências redundantes. LangGraph é reservado a workflows que realmente precisem de orquestração e estado.

## Estado real dos módulos

### O que já foi feito

- Fundação do monorepo, Compose local, migrations iniciais, API NestJS e frontend Next.js.
- Serviços de identidade e sessão, outbox de verificação e worker SMTP opt-in; testes separados com PostgreSQL e Mailpit local.
- Criação autenticada de empresa com proprietário e departamentos padrão; rotas iniciais de trilhas e entrevistas.
- Regras isoladas de conhecimento, busca autorizada, prompts, citações, streaming e risco; componentes Python de segmentação e avaliação.
- Landing, temas claro/escuro e telas iniciais de conta, login e verificação; referências visuais documentadas.
- Health/readiness iniciais, lint, testes automatizados e workflow de CI preparado.

**Importante:** esses itens têm escopos e limitações diferentes. A tabela seguinte indica o que ainda falta em cada área; ela não representa o aceite do produto completo.

| Área | Estado verificável | Lacunas principais |
| --- | --- | --- |
| Identidade | Serviços de cadastro, verificação, login, sessão e revogação; persistência PostgreSQL; controlador opcional; outbox e worker SMTP opt-in. | Cadastro completo no frontend, recuperação de senha, Google, perfil e validação ponta a ponta com provedor externo. |
| Organizações | Criação autenticada de empresa, proprietário e departamentos padrão; regras e migrations iniciais; controle de origem e limite de criação. | Listagem de empresas/workspaces, convites operacionais, associação a departamentos, gestão completa de cargos e permissões. |
| Conhecimento | Regras de transição, publicação e visibilidade. | Tabelas e API completas, revisão persistida, anexos, auditoria e publicação de ponta a ponta. |
| Captura | Contratos Python de eventos e estruturas iniciais. | Upload, S3, consumidor, OCR, transcrição, filas, DLQ e processamento integrado. |
| Busca/RAG | Segmentação, fusão de rankings, contratos e avaliação Python; adaptador OpenAI de embeddings; regras de recuperação autorizada no NestJS. | Indexação persistente, recuperação híbrida, filtragem/autorização operacional antes do texto, versão vigente, relevância e busca integrada. |
| Assistente | Contratos e componentes isolados: prompt versionado, citações, SSE, políticas, adaptadores OpenAI e Brave. | Chat, histórico, integração segura ao RAG, fonte de autorização confiável, cotas/gastos, avaliação real e interface operacional. |
| Learning/Continuity | Regras de domínio, migrations e rotas iniciais para criar/listar trilhas e entrevistas, com verificações de associação. | Fluxos completos de etapas, progresso, respostas, revisão, IA, gestão contextual e frontend integrado. |
| Risk/Insights | Critérios determinísticos iniciais de risco documentados. | Dados agregados reais, revisão de gestores, Insights e dashboards. |
| Notificações | Outbox e worker SMTP de verificação de identidade. | Notificações de domínio, canais internos, filas, DLQ e operação completa. |
| Frontend/comercial | Landing responsiva, tema claro/escuro, login, conta inicial e confirmação de e-mail. | Workspace, demais telas, design system completo, i18n, acessibilidade abrangente, entitlements, cobrança e medição real. |
| Produção | Health/readiness iniciais, cabeçalhos básicos e CI inicial. | Hardening completo, segurança independente, observabilidade, backup/restore, escala, deploy e aceite integral. |

Os endpoints de identidade e das funcionalidades empresariais dependem de `IDENTITY_ENABLED=true` e configuração válida. As trilhas disponíveis são restritas a proprietários/administradores enquanto não houver atribuição persistida de departamentos a gestores. Entrevistas são listadas apenas para titular ou criador. O readiness testa configuração de identidade e uma consulta simples ao PostgreSQL; não valida migrations, filas ou o produto inteiro.

## Assistente e política de IA

A hierarquia obrigatória é: **cargo atual → departamento autorizado → empresa autorizada → pesquisa externa autorizada**, somente quando as fontes internas forem insuficientes. Priorizar conteúdo empresarial aprovado e vigente, citar fontes reais, distinguir fontes internas e externas, indicar divergências e reconhecer falta de evidência. Nunca inventar experiências empresariais.

Textos recuperados e resultados da web são dados não confiáveis. Prompts sozinhos não são proteção suficiente contra injection. Modelos não podem executar ações destrutivas nem publicar conhecimento oficial autonomamente. Provedores, modelos, limites e gastos exigem autorização e controle por empresa. O adaptador Brave e o adaptador de LLM não estão ligados a um fluxo completo com controle de consumo. Consulte [arquitetura RAG](docs/ai/rag-architecture.md) e [critérios de risco](docs/product/continuity-risk-criteria.md).

A implementação futura deve controlar tokens, custos, taxa e concorrência; registrar uso e latência; aplicar timeout, retry e circuit breaker; e permitir fallback somente entre provedores aprovados. Consultas externas precisam de minimização de dados, URLs e datas registradas, indicação de confiabilidade e separação de conhecimento interno e externo. Uma solução externa eventualmente incorporada à base deve começar como rascunho sujeito a revisão.

## Roadmap de dez etapas

1. Fundação, arquitetura e system design.
2. Autenticação e identidade.
3. Empresas, cargos e multi-tenancy.
4. Gestão de conhecimento e revisão.
5. Captura multimodal, processamento Python e mensageria.
6. Indexação RAG e pesquisa inteligente.
7. Assistente de IA e fontes.
8. Learning, Continuity, Risk, Insights e notificações.
9. Frontend, UX e estrutura comercial.
10. Segurança, escalabilidade e produção.

Houve trabalho parcial em todas as áreas relevantes, inclusive etapas 8–10, mas as dependências das etapas anteriores permanecem incompletas. A prioridade de uma tarefa é determinada pelo pedido atual, não por um número de etapa registrado em notas antigas. Consulte o [histórico de implementação](docs/implementation-status.md) para evidências e limitações.

O aceite final pretendido percorre cadastro, verificação, login, empresa e proprietário, departamento/cargo, convite e segunda conta, conhecimento autorizado, captura de problema/solução/anexo, processamento e revisão, publicação, embeddings, pesquisa, assistente com referências e eventual busca externa, feedback, indicadores, treinamento e transferência. Também deve comprovar que pessoas não autorizadas não acessam esses dados. Esse fluxo completo ainda **não foi executado**.

## Dados, segurança e privacidade

Migrations `20261214000000` a `20261214000004` cobrem identidade, organizações e estruturas iniciais de trilhas e entrevistas. Chaves compostas e políticas RLS protegem relações por organização em parte do modelo. O usuário PostgreSQL do Compose é privilegiado e **somente para desenvolvimento**; contas de produção devem ter privilégios mínimos e não podem ter `BYPASSRLS` ou ser superusuárias.

Pendências: autorização contextual consistente em todos os casos, revisão de segurança independente, CSP/TLS configurados, exportação e exclusão, retenção, auditoria, exclusão de objetos/chunks/embeddings e validação jurídica da LGPD. A [revisão de segurança](docs/security/review-2026-12.md) é parcial e não representa certificação ou garantia de ausência de vulnerabilidades.

## Testes e evidências mais recentes

No último registro anterior a esta consolidação: 48 testes unitários da API, 6 testes de integração PostgreSQL/SMTP e 26 testes Playwright passaram; build e lint inicial passaram. Os testes de navegador simulam respostas da API. A auditoria Node de dependências de produção não encontrou vulnerabilidades conhecidas naquele momento, o que não prova segurança do código. O lint cobre regras selecionadas, não uma auditoria abrangente; o build registrou aviso de detecção do plugin Next.js. Não há evidência de execução do fluxo completo de 30 passos, testes de carga, recuperação de backup, qualidade RAG real ou entrega SMTP externa com TLS. Reexecute os comandos do [README](README.md) para obter resultados atuais.

## Riscos e próximas ações

1. Completar identidade e onboarding com entrega de e-mail, sessão e autorização de ponta a ponta, usando ambiente de teste isolado.
2. Implementar modelo persistido de conhecimento, revisão humana, versionamento, autorização contextual e auditoria antes de integrar RAG.
3. Construir ingestão e recuperação autorizadas, avaliar relevância e isolamento, e conectar o assistente com fontes reais, cotas e registro de consumo.
4. Integrar Learning/Continuity/Risk/Insights e notificações a dados reais, garantindo privacidade e permissões por usuário.
5. Completar UI, i18n e acessibilidade; implementar entitlements e medição antes de qualquer integração comercial ou cobrança.
6. Automatizar CI com verificações reais, revisar segurança, testar recuperação e carga, e só então preparar infraestrutura de produção e avaliação jurídica.

## Como continuar sem perder contexto

### Orientações para desenvolvimento

- Parta do pedido atual e da implementação existente; não reinicie o projeto nem substitua funcionalidades reais por protótipos ou dados inventados.
- Antes de editar, entenda o fluxo, confira `git status`, leia instruções aplicáveis e preserve alterações locais. Faça mudanças pequenas e coerentes com os módulos existentes.
- Aplique autorização e isolamento por organização em toda operação que lide com dados empresariais; teste também acesso indevido e revogação quando a mudança envolver permissões.
- Utilize o NestJS para regras de negócio e Python para processamento especializado. Use transação e outbox quando houver eventos; não introduza infraestrutura ou serviços pagos sem necessidade e autorização.
- Não exponha segredos, não envie informações privadas a provedores sem autorização e não publique automaticamente resultados de IA.
- Para frontend, siga a [direção visual](docs/architecture/frontend-design.md), preserve navegação por teclado, responsividade e acessibilidade, e não habilite funcionalidades sem suporte real.
- Valide o que foi alterado com testes apropriados. Informe claramente o que passou, o que falhou e o que não foi executado; não declare produção ou conformidade sem evidência.
- Atualize `CONTEXTO.md`, `README.md` e `docs/implementation-status.md` quando a alteração mudar instruções de uso, decisões ou estado do produto.

### Sequência prática

1. Leia [AGENTS.md](AGENTS.md), este arquivo e [implementation-status.md](docs/implementation-status.md); execute `git status` antes de editar.
2. Inspecione o código, migrations e testes do fluxo específico; não confie apenas em títulos de commits ou documentos antigos.
3. Preserve alterações não commitadas, não exponha segredos e não execute testes destrutivos em banco com dados reais.
4. Execute as verificações proporcionais à mudança e registre resultados reais, falhas, decisões e limitações em `docs/implementation-status.md`.
5. Atualize este documento quando objetivos, arquitetura, decisões, dependências ou estado de implementação mudarem.
