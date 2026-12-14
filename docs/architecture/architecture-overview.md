# Arquitetura

Mon?lito modular NestJS, com regras de neg?cio isoladas por dom?nio e adaptadores para persist?ncia e mensageria. Processamento especializado roda em workers Python.

```mermaid
C4Context
 Person(user, "Colaborador")
 System(knowback, "KnowBack", "Mem?ria empresarial")
 Rel(user, knowback, "Consulta e registra conhecimento")
```

Decis?es, n?o funcionalidades existentes: PostgreSQL com tenant_id obrigat?rio, autoriza??o no servidor e RLS como defesa adicional; eventos via outbox na mesma transa??o; consumidores idempotentes. Testes de isolamento s?o obrigat?rios antes de dados reais.
