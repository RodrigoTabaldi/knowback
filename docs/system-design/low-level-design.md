# Desenho detalhado

A escrita de conhecimento e o evento de outbox devem compartilhar uma transa??o. Um publicador confirma entrega antes de marcar o evento; duplicatas s?o esperadas e consumidores registram IDs processados. Consultas e objetos sempre exigem escopo de tenant e autoriza??o. Estas capacidades ainda n?o foram implementadas.
