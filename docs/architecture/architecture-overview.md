# Arquitetura

Estado atual: a API registra health, readiness e Swagger. Com identidade habilitada e configurada, registra também rotas parciais de identidade, organizações, trilhas, entrevistas e conhecimento textual. Sessões e associações ativas são verificadas no servidor; as operações empresariais existentes usam transações PostgreSQL com contexto de tenant e RLS como defesa adicional. A autorização por departamento e cargo ainda não está ligada a esses fluxos. Conhecimento textual publicado tem busca lexical inicial; RAG e assistente integrados ainda não existem. O projeto Python contém componentes isolados, não um consumidor de fila operacional. As demais seções descrevem a arquitetura planejada, não uma implantação pronta.

Mon?lito modular NestJS, com regras de neg?cio isoladas por dom?nio e adaptadores para persist?ncia e mensageria. Processamento especializado roda em workers Python.

```mermaid
C4Context
 Person(user, "Colaborador")
 System(knowback, "KnowBack", "Mem?ria empresarial")
 Rel(user, knowback, "Consulta e registra conhecimento")
```

Decis?es, n?o funcionalidades existentes: PostgreSQL com tenant_id obrigat?rio, autoriza??o no servidor e RLS como defesa adicional; eventos via outbox na mesma transa??o; consumidores idempotentes. Testes de isolamento s?o obrigat?rios antes de dados reais.
