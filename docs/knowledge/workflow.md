# Conhecimento: workflow inicial

O código atual contém apenas regras de domínio isoladas. As transições não executam autorização nem persistem decisões; chamadas futuras devem validar permissão e escopo de revisão em dados confiáveis antes de aplicá-las.

```mermaid
stateDiagram-v2
  draft --> processing
  draft --> pending_review
  processing --> pending_review
  processing --> processing_failed
  processing_failed --> processing
  pending_review --> approved
  pending_review --> changes_requested
  pending_review --> rejected
  changes_requested --> draft
  changes_requested --> pending_review
  rejected --> draft
  approved --> published
```

Uma revisão produz uma versão candidata separada. O ponteiro público só deve mudar atomicamente após aprovação, em transação que grave o evento na outbox. É necessário controle de concorrência e testes com PostgreSQL. As demais transições para arquivamento constam no código; arquivamento de um registro publicado requer atualização transacional do ponteiro e do evento.

A leitura depende de membership ativo e escopo explícito. A função não comprova que os dados foram carregados de fonte confiável nem aplica RLS. A autorização por status e revisão também ainda precisa ser implementada.
