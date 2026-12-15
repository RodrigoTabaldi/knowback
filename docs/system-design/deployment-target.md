# Implantação: mínimo e crescimento

Estas são opções de arquitetura, não recursos provisionados nem capacidade já entregue.

## Primeiros clientes — alvo mínimo

Uma aplicação web e uma API NestJS sem estado persistente local, PostgreSQL gerenciado com backups e restauração testada, armazenamento de objetos privado e fila com DLQ. Separar credenciais e ambientes, usar TLS, segredo gerenciado, logs e alarmes. Antes de implantação são necessários readiness que verifique dependências críticas, desligamento gracioso testado, controle de migrações, contas de banco sem superusuário/BYPASSRLS, autorização contextual e isolamento validado. O código atual não fornece todos esses controles.

## Crescimento — alvo

DNS → CDN/WAF → frontend e ALB → réplicas de API → PostgreSQL primário, com réplicas opcionais para leituras tolerantes a atraso. Sessões, autorizações, revogação e leituras sensíveis a consistência permanecem no primário. Arquivos privados no S3; outbox transacional entrega eventos à SQS/DLQ; workers Python escalam separadamente. Redis somente com necessidade medida e chaves/invalidação que respeitem tenant e permissões. Auto Scaling, pooling, backpressure, instrumentação, recuperação e custos devem ser definidos e testados antes de uso.

Terraform, CI/CD de deploy, SLOs medidos, read replicas, WAF, filas de domínio, recuperação e observabilidade operacional ainda não foram implementados. Nenhum recurso AWS foi criado por esta revisão. Estimativas exigem região, volume, retenção e disponibilidade escolhidos; provedores de IA, armazenamento, computação, rede e banco geram custos variáveis.

Há um workflow inicial de CI para verificações já existentes, ainda não executado no GitHub e sem deploy. A API expõe `/health` (processo) e `/health/ready` (identidade configurada e teste simples de conexão ao primário). O readiness não valida migrations, filas ou capacidade de atender aos casos de uso completos.
