# System design

```mermaid
flowchart LR
 U[Usu?rio] --> CDN --> WEB[Next.js] --> ALB --> API[NestJS stateless]
 API --> DB[(PostgreSQL)]
 API --> S3[(S3)]
 API --> OUT[Outbox]
 OUT --> Q[SQS + DLQ]
 Q --> W[Workers Python]
 W --> S3
```

MVP: uma API, PostgreSQL, object storage e fila; backups e monitoramento desde o in?cio. Produ??o alvo: ALB, m?ltiplas r?plicas, pool de conex?es, r?plicas de leitura para consultas tolerantes a atraso, CDN e cache distribu?do quando justificados. Workers escalam por profundidade de fila, com limites de concorr?ncia e backpressure. Timeouts, retries com jitter, circuit breaker, idempot?ncia, health checks e DLQ devem ser implementados antes de depender desses fluxos. Definir RPO/RTO, testar restaura??o e recupera??o regional.
