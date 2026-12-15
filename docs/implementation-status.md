# Estado de implementa??o

## Documentação de entrada e navegação

O README foi reorganizado para apresentar a proposta do produto, orientar execução local, separar o estado atual do desenho-alvo e apontar limites do protótipo. Foram adicionados dois diagramas SVG: componentes existentes e System Design proposto para crescimento. `arquivo.md` documenta responsabilidades das pastas, distinguindo código parcial de diretórios reservados e infraestrutura não implantada. Verificações desta atualização documental: links locais em README/arquivo.md resolvem, os SVGs são XML válido e `git diff --check` não reportou erros. Nenhum teste de aplicação ou build foi executado, pois não houve alteração de código executável.

## Direção visual do frontend

O frontend existente recebeu uma camada visual inspirada no portfólio indicado pelo usuário: fundos escuros e azul-marinho, bordas sutis, cartões arredondados, ícones lineares e destaques azuis. A mudança atinge landing e telas de autenticação existentes, preservando os dois temas e os fluxos já implementados; não acrescenta funcionalidades de produto. Os 26 testes Playwright passaram em desktop/mobile, incluindo verificações automatizadas de acessibilidade nas páginas cobertas. A revisão manual de acessibilidade continua pendente.

## Contexto de produto e documentação

O `CONTEXTO.md` e o `README.md` foram organizados com navegação por objetivos, instruções de execução e separação explícita entre implementação e planejamento. A visão apresentada para a startup, incluindo exemplos, público inicial, preços e projeções hipotéticas, está em `docs/product/brief-startup.md`; os valores não são planos ativos. A sugestão de C#/ASP.NET na visão de negócio não substitui a decisão existente por NestJS; nenhuma migração foi feita. Visão e roadmap foram atualizados para evitar tratar etapas parciais como concluídas. Verificados links locais e `git diff --check`; nenhuma funcionalidade ou teste de aplicação foi alterado nesta atualização documental.

## Continuação: criação de empresa

Continuação de identidade: adicionado processo opt-in `identity:delivery-worker` para consumir a outbox existente e entregar links por SMTP, exigindo TLS para servidores não locais e mantendo timeouts. Foi validada entrega real a um Mailpit local; isso não valida TLS, provedor SMTP externo ou o cadastro completo no navegador. A entrega é pelo menos uma vez, e a operação SMTP ainda ocorre dentro da transação de processamento; monitoramento, DLQ e reprocessamento operacional continuam pendentes.

Após essa conexão passaram 48 testes unitários da API, 6 integrações PostgreSQL/SMTP e 26 testes Playwright (as respostas HTTP do navegador são simuladas). O build e o lint inicial passaram; a web foi reproduzida do cache no último build. Auditoria de dependências de produção não encontrou vulnerabilidades conhecidas naquele momento. O CI foi atualizado para usar Mailpit, mas ainda não foi executado no GitHub.

Adicionada página `/verify-email`, que lê o token do link, o remove da URL após a carga e o envia à rota real de verificação apenas mediante clique. Resposta HTTP usa `Referrer-Policy: no-referrer` e `Cache-Control: no-store`; isso não elimina a presença inicial do token na requisição ou em logs de infraestrutura. Os testes Playwright usam API simulada; a entrega de e-mail ainda não está integrada a um worker operacional no produto. Vinte e seis testes Playwright passaram em desktop/mobile.

`POST /organizations` conecta a sessão autenticada ao criador PostgreSQL já existente, verifica origem, aplica limite por usuário, valida nome/identificador e cria empresa, proprietário e departamentos padrão na mesma transação. Identificador duplicado retorna 409. A página de conta disponibiliza o formulário e utiliza o proxy para a API; a função depende de identidade habilitada e configuração do `WEB_ORIGIN` e `API_INTERNAL_ORIGIN`. Não existe ainda uma listagem de empresas ou workspace completo.

Um teste HTTP com sessão e banco PostgreSQL reais validou criação, vínculo de proprietário, departamentos, origem, sessão revogada e conflito; 5 testes de integração PostgreSQL passaram no total. Os 22 testes Playwright passaram com respostas de API simuladas, portanto não comprovam integração navegador/API real. Também passaram 46 testes unitários da API, lint inicial, build e auditoria de dependências de produção. O aviso do plugin Next.js no build permanece; o lint separado o executa. As etapas e o aceite completo continuam pendentes.

## Continuação operacional

Continuação: o override restrito de `glob` para `@fastify/static` removeu os quatro avisos moderados de produção, e a auditoria retornou sem vulnerabilidades conhecidas. A API iniciou e serviu a página e os arquivos JS/CSS do Swagger; o workflow agora verifica esses arquivos. A compatibilidade de outras opções do adaptador estático não foi exaustivamente testada. ESLint foi configurado para verificar construtos perigosos e código inalcançável na API e no frontend; as duas tarefas passaram. É um perfil inicial, não uma revisão completa de qualidade, acessibilidade ou estilo. Quatro integrações PostgreSQL e a instalação com lockfile congelado também passaram. O workflow não foi executado no GitHub.

O perfil de lint do frontend também inclui as regras recomendadas do plugin Next.js, e `turbo.json` inclui a configuração compartilhada no cálculo de cache. O lint passou sem usar cache e o build do monorepo passou; o build integrado do Next.js ainda emite aviso de que não detectou o plugin, apesar do lint separado executá-lo. As regras cobrem apenas uma parte das verificações solicitadas.

Foi adicionada prontidão em `GET /health/ready`: retorna 503 quando a identidade está desabilitada ou o PostgreSQL não responde; limita o tempo de espera e compartilha sondagens simultâneas. `GET /health` permanece apenas liveness. A prontidão testa conexão com o banco, não confirma migrations nem saúde de todos os fluxos. Hooks de shutdown e cabeçalhos HTTP conservadores foram adicionados; CSP do frontend, TLS e encerramento gracioso sob carga continuam pendentes.

O teste real de inicialização detectou falta de `@fastify/static` para Swagger; a dependência compatível foi adicionada. No processo local, health e Swagger retornaram 200, readiness retornou 503 com identidade desativada e 200 com identidade e PostgreSQL ativos. Passaram 46 testes unitários da API e quatro integrações PostgreSQL. Após a nova dependência, `pnpm audit --prod` indica quatro avisos moderados de `glob`/`minimatch` e nenhum alto ou crítico; as condições de exploração e alternativas compatíveis exigem revisão. O pipeline `.github/workflows/ci.yml` foi preparado com testes reais e smoke test, mas ainda não foi executado no GitHub. Não há tarefas de lint ou formatação configuradas; os testes de RAG, carga e aceite completo continuam pendentes.

## Revisão de produção — parcial

Em dezembro de 2026 foi executada uma revisão parcial das rotas e dependências, sem revisão independente. `pnpm audit --prod` reportou 65 alertas antes da atualização e nenhum conhecido depois das atualizações de Next.js/NestJS e overrides de PostCSS/Sharp. Não interpretar o resultado como ausência de falhas no código. Passaram 43 testes unitários de API, 33 Python, 4 integrações PostgreSQL, 20 testes Playwright e build do monorepo. O comando de lint não tem tarefas. O teste completo de aceite, carga, recuperação, mensageria e avaliação RAG real não foram executados. O produto não está pronto para produção. Consulte `docs/security/review-2026-12.md` e `docs/system-design/deployment-target.md`.

## Frontend — início da etapa 9

Continuação: criada página de conta que consulta a sessão e permite logout, sem expor dados de workspace fictícios. Os testes de conta e login simulam as respostas da API; ainda não comprovam o percurso completo com credenciais reais. Foram corrigidos contrastes encontrados por axe. Passaram 20 testes Playwright desktop/mobile, incluindo verificações automáticas WCAG 2 A/AA e 2.1 A/AA nas páginas disponíveis e no tema claro; inspeção manual e acessibilidade abrangente continuam pendentes. O build Next.js passou. Restam áreas de produto, autenticação fim a fim, i18n, planos e medição real, entre os demais requisitos.

Continuação: foram adicionados alternância e persistência de tema claro/escuro e uma tela de login atrás de `NEXT_PUBLIC_IDENTITY_ENABLED=true`, com proxy para as rotas de identidade. O formulário trata falha e aguarda resposta bem-sucedida; não há área de trabalho após o login. Oito testes Playwright passaram em desktop e mobile; os testes de login usam respostas simuladas, portanto não validam a autenticação integrada. O build do Next.js passou. Persistem pendências de acessibilidade completa, internacionalização, outras páginas, design system, billing e medição real.

Criada uma landing page responsiva com identidade visual inicial, textos centralizados em português, indicação de desenvolvimento, navegação por âncoras e TypeScript strict. Não exibe dados empresariais ou fluxos não implementados. Quatro testes Playwright passaram em Chromium desktop e mobile, cobrindo navegação, ausência de transbordamento horizontal e link de acesso por teclado; o build Next.js passou. Isso não é uma auditoria completa de acessibilidade. Design system completo, Tailwind/shadcn, tema claro, áreas autenticadas, i18n, planos, medição real e demais requisitos da etapa permanecem pendentes. Detalhes em `docs/architecture/frontend-design.md`.

## Etapa 8 — início parcial

Conexão inicial: quando `IDENTITY_ENABLED=true` e a configuração obrigatória de identidade está presente, Nest registra o controller de identidade e as operações POST/GET `organizations/:organizationId/learning-paths` e `organizations/:organizationId/continuity-interviews`. Sessão e origem são verificadas no servidor; a associação ativa é consultada em cada transação. Por ausência de atribuições de departamentos a gestores, trilhas estão restritas a proprietários e administradores. Entrevistas podem ser criadas pelo próprio titular ou por proprietário/administrador e listadas apenas pelo titular ou criador. O teste HTTP/PostgreSQL usa sessões simuladas e verifica revogação de associação, privacidade, roles, tenant e origem; o teste de identidade existente verifica sessões no banco separadamente. A aplicação ainda não oferece criação de etapas, conclusões, respostas, revisão, IA, dashboards, notificações ou interface. A habilitação não constitui conclusão dos módulos.

Verificação após a conexão: 43 testes unitários da API, 4 integrações PostgreSQL e 33 testes Python passaram. O build passou, com a web reproduzida do cache. `lint` não executa tarefas. A configuração e as limitações estão descritas no README.

Continuação: Docker Desktop foi iniciado e o PostgreSQL local do Compose está em execução. As cinco migrations foram aplicadas. `Migration20261214000004` cria tabelas iniciais de trilhas, etapas, conclusões, entrevistas, respostas e rascunhos com chaves compostas e RLS por empresa. Três testes de integração passaram no PostgreSQL, incluindo leitura isolada das novas tabelas com papel sem bypass de RLS e o teste existente de identidade. RLS não implementa autorização entre usuários da mesma empresa; o esquema ainda não está ligado a repositórios de aplicação, endpoints, IA ou interface e não cobre revisão, histórico ou notificações. Passaram 43 testes unitários da API, 33 testes Python e build; lint não possui tarefas. Não apresentar os módulos como concluídos.

Continuação: adicionadas regras isoladas para cálculo de progresso de trilha e estados de entrevista, além de criação de rascunho somente a partir de entrevista concluída. A orientação de entrevista proíbe solicitar credenciais e publicar automaticamente, mas texto de prompt não garante proteção técnica. Não há persistência, integração com IA, controle de acesso, endpoints ou telas para essas regras. Foram executados 43 testes unitários da API e 33 testes Python; o build passou (web em cache) e o lint continua sem tarefas configuradas. Os módulos solicitados continuam incompletos.

O pedido atual autoriza iniciar Learning, Continuity, Risk e Insights, embora os fluxos essenciais das etapas anteriores ainda não estejam operacionais nem validados de ponta a ponta. Foi adicionada apenas a regra determinística `apps/api/src/risk/domain/continuity-risk.ts`, com critérios em `docs/product/continuity-risk-criteria.md` e testes unitários. Ela recebe contagens agregadas, explicita dados faltantes e não gera dados nem avalia indivíduos. Não há integração com banco, API, permissões, revisão por gestores ou dashboards. Learning, Continuity, Insights e as notificações solicitadas permanecem pendentes. Não declarar a etapa concluída.

Verificação: 41 testes unitários da API e 33 testes Python passaram; build passou (web reproduzida do cache), incluindo compilação TypeScript da API. O comando de lint não executa tarefas. Docker está instalado, mas o daemon está inacessível, portanto não houve testes de banco, RLS ou ponta a ponta. Próximas ações: completar e validar identidade, associação, conhecimento publicado e recuperação autorizada; depois implementar persistência transacional, autorização e integração dos módulos, notificações por outbox e indicadores agregados reais.

## Estado atual recuperado — etapa 7

O pedido atual prioriza a etapa 7; a etapa 8 ainda não foi iniciada. Os títulos de commits não comprovam conclusão. A API registrada em `apps/api/src/main.ts` expõe apenas health e Swagger; a página Next.js é estática. Não há fluxo operacional de chat ou RAG, e nenhuma etapa de produto está concluída de ponta a ponta.

- Etapa 1: monorepo, Compose, documentação e build iniciais; sem validação operacional completa.
- Etapa 2: serviços e adaptadores de identidade, sessões e migrations parciais; controller não registrado, integração PostgreSQL não validada nesta sessão; faltam Google, recuperação e perfil.
- Etapa 3: regras de autorização, catálogo, criação de empresa e algumas migrations/RLS; faltam integração à API, memberships completos e validação real de isolamento.
- Etapa 4: regras de publicação e visibilidade; não há tabelas de conhecimento, API ou interface.
- Etapa 5: contratos de eventos e funções Python; faltam captura, filas, outbox de domínio e processamento integrado.
- Etapa 6: chunking, fusão de rankings, métricas e adaptador OpenAI de embeddings; faltam armazenamento, indexação e pesquisa autorizada operacionais.
- Etapa 7: políticas, portas, busca Brave, componentes isolados de prompts, citações, recuperação e SSE; faltam persistência de conversas, integração, autorização atual, contabilização, interface e testes ponta a ponta.
- Etapa 8: sem módulos Learning, Continuity, Risk ou Insights operacionais; não avançar antes do escopo autorizado.

O daemon Docker estava indisponível; migrations e testes PostgreSQL/RLS não foram executados. Os testes unitários não comprovam isolamento em produção. O build passou, 37 testes da API foram reproduzidos do cache e 33 testes Python executados; `lint` não possui tarefas. Dependências de provedores, configurações e dados sensíveis devem ser autorizadas por empresa antes de uso. Prioridades: modelo persistente de conhecimento aprovado e recuperação autorizada, identidade integrada, conversa e controle transacional de uso, seguidos por integração e testes reais. Consulte `docs/ai/rag-architecture.md` e `docs/adr/0001-modular-monolith.md`.

Continuação da etapa 7: `apps/api/src/assistant/infrastructure/openai-llm.ts` usa o SDK oficial, separa instruções dos dados, desativa armazenamento da resposta, limita saída e tempo e rejeita respostas incompletas. Exige autorização explícita ao criar o adaptador, mas essa autorização ainda não é conectada a configurações confiáveis; tampouco há controle de consumo, integração com o chat ou teste com provedor real. Após a alteração, 39 testes da API passaram. Não habilitar o adaptador em produção nessas condições.

O serviço de citações agora exige tanto o identificador quanto a versão citada: se a versão atual mudar, a referência antiga deixa de resolver em vez de apontar silenciosamente para outra versão. A verificação continua dependente de um repositório real que aplique autorização e verifique a publicação vigente; o teste existente usa dados simulados. Após essa correção, passaram 39 testes da API e 33 testes Python.

Funda??o inicial: workspace pnpm/Turbo, aplica??o Next.js m?nima, API NestJS/Fastify com health e Swagger, Compose local e documenta??o arquitetural. O endpoint health verifica apenas o processo.

Ainda n?o implementado: autentica??o, multi-tenancy, MikroORM e migrations, regras de neg?cio, outbox, DLQ, workers, IA, Terraform, CI, Tailwind, shadcn/ui, logs estruturados completos, correlation IDs e testes. N?o usar em produ??o.

A execu??o depende de ferramentas e instala??o de depend?ncias; consulte o resultado da sess?o para verifica??es e falhas. Pr?ximo passo: estabelecer identidade e isolamento entre tenants com testes antes de persistir dados reais.

## Identity — início da implementação

Pull em fast-forward: repositório já atualizado. Foram adicionadas funções de domínio para gerar tokens opacos aleatórios de 256 bits, calcular seus digests SHA-256 e validar limites de comprimento de senha, com testes unitários. Essas funções ainda não estão conectadas a endpoints ou persistência e não constituem autenticação. A política de senha deve ser revisada antes de integrá-la ao produto.

Verificação: compilação TypeScript da API e dois testes unitários passaram. Dependências instaladas e lockfile gerado. Docker não estava disponível no PATH; migrations, testes de integração e E2E não foram executados. Falta implementar integralmente cadastro, verificação, login, Argon2id, sessões, recuperação, Google OIDC/PKCE, proteção CSRF e rate limiting, frontend e demais requisitos de Identity. Não utilizar para autenticação ou em produção.

## Núcleo empresarial — início

Foi adicionada uma política de domínio para permissões por papel empresarial, membership ativo e organização, com escopo de departamento para ações elevadas de gerente. Platform Admin não concede acesso empresarial por si só. A política ainda não está ligada à API, a dados ou à autenticação e não substitui regras de acesso a conteúdo privado.

A compilação da API e cinco testes unitários passaram. Não há implementação de empresas, convites, RLS, migrations, auditoria, frontend ou testes de isolamento no PostgreSQL. A autenticação também permanece ausente; o critério de aceite não foi atingido. Não usar com dados reais.

## Avanço do núcleo empresarial

Adicionados os 14 departamentos padrão e um catálogo de títulos profissionais sem instruções que possam ser confundidas com procedimentos internos. A avaliação de convite cobre expiração, revogação, limite de usos, domínio exato e aprovação. Essas regras são isoladas: exigem e-mail previamente verificado e não criam memberships. A futura implementação deve consumir o convite e criar o membership em uma única transação, com bloqueio ou atualização condicional, verificar contexto e permissões no servidor e não aceitar papéis privilegiados fornecidos pelo usuário.

Verificação: build TypeScript da API e oito testes unitários passaram. A autenticação, persistência, RLS, endpoints, interface e testes de integração continuam pendentes; o critério de aceite não está atendido.

## Conhecimento — início

Adicionadas regras isoladas para transições de estados e escolha de uma versão aprovada para publicação, além de regra de visibilidade para autor, organização, departamento, cargo ou usuários específicos. A versão publicada anterior é preservada até a seleção explícita de uma versão aprovada. Consulte docs/knowledge/workflow.md. Nenhuma regra está ligada a endpoint ou persistência e não oferece proteção operacional.

A API compilou e onze testes unitários passaram. Autenticação, multi-tenancy operacional, CRUD, editor, workflow persistido, auditoria, outbox, indexação, migrations, APIs e telas continuam pendentes. O critério de aceite não está atendido.

Revisão: a regra isolada de leitura agora restringe versões não publicadas ao autor com membership ativo; a revisão por terceiros ainda requer fluxo próprio e autorização contextual. Doze testes unitários passaram após recompilação. As limitações de persistência, segurança operacional e critério de aceite acima permanecem.

## Processamento multimodal — início

Foi criado o projeto Python de ingestão com uv, Pydantic e pytest. O contrato inicial valida dois tipos de solicitação, versão, IDs e data com fuso horário; campos extras são rejeitados. Validar um evento não comprova a autorização do tenant. Seis testes unitários passaram.

Não existe consumidor, contrato compartilhado com Node, upload, S3, verificação de arquivos, transcrição, OCR, IA, outbox, DLQ ou interface. Não há autenticação nem isolamento operacional. Não enviar dados reais; o fluxo de aceite e os testes de integração continuam pendentes.

## RAG — início

Foram adicionadas funções isoladas de segmentação determinística e fusão RRF ao projeto Python, com testes de limites, hashes e rankings. A fusão pressupõe resultados já autorizados; não há qualquer pesquisa conectada. Os 12 testes Python passaram. Ainda faltam embeddings, indexação, PostgreSQL, filtros de autorização, fila, contratos de provedores, avaliação de relevância e interface. O critério de aceite não foi atingido.

Continuação: adicionados contratos Python para embeddings, recuperação, segmentação e reranking, além de métricas Precision@K e Recall@K com testes. São interfaces sem implementações de provedor; os testes de métricas usam dados artificiais e não medem relevância de um sistema de busca. Quatorze testes Python passaram. A implementação de RAG funcional e seus controles operacionais continuam pendentes.

Continuação RAG: adicionada preparação de indexação com validação de vetores e interface de substituição condicionada à versão vigente. A implementação PostgreSQL, verificação transacional, autorização de provedor, fila e idempotência persistente permanecem pendentes. Vinte testes Python passaram; os testes usam doubles e não validam banco nem provedor real.

Continuação RAG: criado modelo validado de metadados de chunks, com tenant, origem, versão, escopos, múltiplos cargos, hash, modelo e datas. O modelo não consulta permissões e não está conectado ao armazenamento; os 29 testes Python são unitários. PostgreSQL, embeddings reais, busca, autenticação e autorização continuam pendentes.

Continuação RAG: implementado adaptador de embeddings com SDK oficial OpenAI, modelo configurável e exigência explícita de autorização na criação; ele ainda não está conectado a credenciais, tenant ou fluxo operacional. Os testes usam cliente simulado, sem chamadas externas. A autorização por empresa deve ser consultada em fonte confiável antes de criar o adaptador. Trinta e dois testes Python passaram. Banco/pgvector, API, controle de acesso real e busca continuam pendentes.

A avaliação agora também detecta identificadores proibidos em toda a lista retornada e representa recall como indefinido quando não há itens relevantes. Trinta e três testes unitários Python passaram; nenhum deles valida uma busca real. O PostgreSQL instalado localmente contém apenas o diretório de dados; servidor e pgvector não foram encontrados. A implementação integrada permanece pendente.

## Assistente empresarial — início

Continuação: adicionados `PromptManager` versionado e `CitationService` com resolução novamente autorizada a cada acesso, além de testes unitários com repositório simulado. O repositório real deve verificar versão vigente e autorização no banco; a filtragem adicional não substitui essa verificação. Instruções no prompt não garantem resistência a prompt injection nem validam afirmações ou citações geradas. Esses componentes ainda não estão conectados ao RAG, a um modelo ou à API. Não há chat operacional, SSE, persistência de conversas, controle de custos ou testes integrados; o critério de aceite permanece pendente.

A inicialização do ORM de identidade foi ajustada para a API tipada do driver PostgreSQL. O build do monorepo passou. Uma camada de recuperação percorre cargo, departamento e empresa, filtrando evidências novamente antes de avaliar suficiência. Ela depende de repositório que filtre permissões e versão vigente antes de carregar texto, de dados de associação confiáveis e de avaliador real de suficiência: nenhum está integrado. Os 32 testes da API e 33 testes Python passaram com componentes simulados; não validam PostgreSQL nem o assistente de ponta a ponta. O comando de lint não encontra tarefas configuradas.

Foram acrescentados um serializador SSE com interrupção da leitura e uma fronteira de busca externa que exige consulta pública previamente revisada, autorizações atuais e reserva de cota. A autorização, a revisão e a cota são portas sem implementação persistente; não há endpoint SSE nem cancelamento efetivo de provedor conectado. A revisão humana de consultas é uma restrição conservadora temporária, não a formulação automática solicitada. Trinta e sete testes da API e 33 testes Python passaram, sem chamadas a provedores ou banco reais. O assistente permanece indisponível.

Adicionada uma política de domínio para priorizar evidências suficientes de cargo, departamento e empresa, e negar pesquisa externa sem autorização da empresa, usuário, provedor e validação da consulta. As entradas ainda não vêm de serviços confiáveis; a política não executa recuperação, não protege dados por si só e não está conectada à API. Quatorze testes unitários da API passaram.

Continuam pendentes RAG operacional, identidade, autorização, chat, SSE, persistência, citações, provedores LLM e web, controles de custos, proteção efetiva contra prompt injection e testes de integração. O critério de aceite não foi atingido.

Continuação do assistente: adicionados contratos de LLM e busca e um adaptador Brave Search com endpoint fixo, timeout, rejeição de redirecionamentos e validação básica de URLs. O adaptador não está integrado nem faz verificação de autorização ou de dados sensíveis; isso é responsabilidade obrigatória do futuro chamador e ainda não foi implementada. Os testes usam respostas simuladas, sem requisição externa. Dezesseis testes da API passaram. O assistente completo permanece pendente.

## Continuação Identity

Adicionado hash e verificação de senhas Argon2id e uma primeira migration MikroORM para usuários, sessões e desafios com digest de tokens. O runner exige DATABASE_URL. O build e 18 testes da API passaram; a tentativa de aplicar a migration falhou com ECONNREFUSED em localhost:5432. A migration não foi validada em PostgreSQL e não está conectada a casos de uso ou endpoints. Autenticação, multi-tenancy e demais fluxos continuam incompletos.

## Interface — aplicação da identidade visual oficial

Aplicada a paleta do manual KnowBack v1.0 (Deep Obsidian, Electric Indigo, Alabaster, Muted Slate e Light Slate) e as assinaturas oficiais clara/escura e o ícone independente extraídos das pranchas do PDF fornecido pelo usuário. As telas existentes receberam superfícies, bordas, ícones, interações de foco/hover, animações discretas e menu móvel operável por teclado. O design evita sombras projetadas e respeita `prefers-reduced-motion`, conforme o manual. O portfólio continua como referência apenas de linguagem de interação.

Validação: build da aplicação web concluído com sucesso em Node.js 26.13.0 (a CI está configurada para Node.js 22). Revisão manual via Playwright em desktop e mobile confirmou a troca de tema/logo, abertura e navegação do menu e ausência de overflow horizontal a 390 px. A suíte E2E do projeto não foi executada nesta alteração.
Aviso do build: o Next.js informou que o plugin ESLint do Next nao foi detectado na configuracao ESLint atual; o build concluiu mesmo assim.
