# KnowBack

O conhecimento permanece, mesmo quando as pessoas v?o embora.

Base inicial de uma plataforma SaaS B2B de mem?ria empresarial. Consulte [status](docs/implementation-status.md) antes de executar.

Requisitos: Node.js, pnpm, Docker Compose. Copie .env.example para .env; execute `docker compose -f infrastructure/docker/compose.yml up -d`, `pnpm install` e `pnpm build`. A API compilada inicia com `pnpm --filter @knowback/api start`; Swagger em localhost:3001/docs. A interface inicia com `pnpm --filter @knowback/web dev`. Credenciais do Compose s?o exclusivamente locais.
