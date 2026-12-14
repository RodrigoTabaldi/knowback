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
