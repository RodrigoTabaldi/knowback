# RAG proposto

Ingest?o ass?ncrona, extra??o, segmenta??o, embeddings versionados e busca h?brida pgvector + full-text. Filtrar por tenant e permiss?es antes de recuperar contexto; respostas devem citar fontes. Avaliar recupera??o, fidelidade, lat?ncia e vazamento. Conte?do recuperado ? n?o confi?vel e n?o pode alterar instru??es. Ainda n?o implementado.

## Componentes iniciais

O worker contém segmentação determinística por caracteres com sobreposição e hash SHA-256, e fusão de rankings por Reciprocal Rank Fusion. O tamanho dos segmentos não é uma contagem de tokens. A fusão exige entradas já filtradas por autorização e versão vigente; ela própria não aplica controles de acesso.

A arquitetura alvo mantém vetores e índices textuais no PostgreSQL/pgvector. A escolha de dimensão e índice depende do modelo e do volume; alterações de dimensão exigem reindexação em paralelo e troca controlada. Embeddings e reranking geram custos por volume e exigem provedor explicitamente autorizado; métricas, limites e retenção devem ser definidos antes do uso. Não há medição de relevância nem avaliação de custos nesta etapa.

## Preparação de indexação

A função de preparação segmenta a versão informada, valida quantidade, dimensão e valores dos embeddings e delega a substituição a um repositório. A interface exige que o adaptador confirme no banco primário, na mesma transação, que a versão ainda está publicada e vigente. O indicador recebido inicialmente não é prova de autorização: o chamador deve obter conteúdo e permissão em fonte confiável, autorizar o provedor antes de enviar dados e implementar idempotência persistente. Ainda não existe adaptador, fila ou integração de ponta a ponta.
