# KnowBack

**Estado atual:** protótipo parcial; a API ainda não oferece chat ou RAG operacional. Consulte [implementação e bloqueios](docs/implementation-status.md) antes de utilizar dados reais. O pedido em andamento prioriza a etapa 7.

Para habilitar as primeiras rotas de identidade, trilhas e entrevistas, configure `IDENTITY_ENABLED=true`, `DATABASE_URL`, `WEB_ORIGIN` e as variáveis `IDENTITY_DELIVERY_KEY_BASE64` e `IDENTITY_RATE_LIMIT_KEY_BASE64` com duas chaves aleatórias distintas de 32 bytes codificadas em base64, depois aplique as migrations. Sem essa configuração a API expõe apenas health. Em produção forneça as chaves por um gerenciador de segredos. As rotas iniciais não oferecem ainda o fluxo completo de treinamento ou entrevista.

Para processar a outbox de verificação, execute separadamente `pnpm --filter @knowback/api identity:delivery-worker`, com `DATABASE_URL`, `WEB_ORIGIN`, a mesma `IDENTITY_DELIVERY_KEY_BASE64` da API, `SMTP_URL` e `EMAIL_FROM`. O Compose oferece Mailpit local em `smtp://127.0.0.1:1025`; mensagens de teste ficam em `http://127.0.0.1:8025`. Para SMTP não local, a conexão exige TLS. O worker usa entrega pelo menos uma vez: pode haver duplicatas após falhas. Não registre a URL SMTP ou os links de verificação em logs.

O conhecimento permanece, mesmo quando as pessoas v?o embora.

Base inicial de uma plataforma SaaS B2B de mem?ria empresarial. Consulte [status](docs/implementation-status.md) antes de executar.

Requisitos: Node.js, pnpm, Docker Compose. Copie .env.example para .env; execute `docker compose -f infrastructure/docker/compose.yml up -d`, `pnpm install` e `pnpm build`. A API compilada inicia com `pnpm --filter @knowback/api start`; Swagger em localhost:3001/docs. A interface inicia com `pnpm --filter @knowback/web dev`. Credenciais do Compose s?o exclusivamente locais.
