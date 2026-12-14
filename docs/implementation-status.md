# Estado de implementa??o

Funda??o inicial: workspace pnpm/Turbo, aplica??o Next.js m?nima, API NestJS/Fastify com health e Swagger, Compose local e documenta??o arquitetural. O endpoint health verifica apenas o processo.

Ainda n?o implementado: autentica??o, multi-tenancy, MikroORM e migrations, regras de neg?cio, outbox, DLQ, workers, IA, Terraform, CI, Tailwind, shadcn/ui, logs estruturados completos, correlation IDs e testes. N?o usar em produ??o.

A execu??o depende de ferramentas e instala??o de depend?ncias; consulte o resultado da sess?o para verifica??es e falhas. Pr?ximo passo: estabelecer identidade e isolamento entre tenants com testes antes de persistir dados reais.

## Identity — início da implementação

Pull em fast-forward: repositório já atualizado. Foram adicionadas funções de domínio para gerar tokens opacos aleatórios de 256 bits, calcular seus digests SHA-256 e validar limites de comprimento de senha, com testes unitários. Essas funções ainda não estão conectadas a endpoints ou persistência e não constituem autenticação. A política de senha deve ser revisada antes de integrá-la ao produto.

Verificação: compilação TypeScript da API e dois testes unitários passaram. Dependências instaladas e lockfile gerado. Docker não estava disponível no PATH; migrations, testes de integração e E2E não foram executados. Falta implementar integralmente cadastro, verificação, login, Argon2id, sessões, recuperação, Google OIDC/PKCE, proteção CSRF e rate limiting, frontend e demais requisitos de Identity. Não utilizar para autenticação ou em produção.
