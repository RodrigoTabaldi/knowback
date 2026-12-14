# Estado de implementa??o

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

Adicionada uma política de domínio para priorizar evidências suficientes de cargo, departamento e empresa, e negar pesquisa externa sem autorização da empresa, usuário, provedor e validação da consulta. As entradas ainda não vêm de serviços confiáveis; a política não executa recuperação, não protege dados por si só e não está conectada à API. Quatorze testes unitários da API passaram.

Continuam pendentes RAG operacional, identidade, autorização, chat, SSE, persistência, citações, provedores LLM e web, controles de custos, proteção efetiva contra prompt injection e testes de integração. O critério de aceite não foi atingido.

Continuação do assistente: adicionados contratos de LLM e busca e um adaptador Brave Search com endpoint fixo, timeout, rejeição de redirecionamentos e validação básica de URLs. O adaptador não está integrado nem faz verificação de autorização ou de dados sensíveis; isso é responsabilidade obrigatória do futuro chamador e ainda não foi implementada. Os testes usam respostas simuladas, sem requisição externa. Dezesseis testes da API passaram. O assistente completo permanece pendente.

## Continuação Identity

Adicionado hash e verificação de senhas Argon2id e uma primeira migration MikroORM para usuários, sessões e desafios com digest de tokens. O runner exige DATABASE_URL. O build e 18 testes da API passaram; a tentativa de aplicar a migration falhou com ECONNREFUSED em localhost:5432. A migration não foi validada em PostgreSQL e não está conectada a casos de uso ou endpoints. Autenticação, multi-tenancy e demais fluxos continuam incompletos.
