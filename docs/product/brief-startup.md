# KnowBack — visão de negócio e hipóteses

Este documento registra a visão apresentada para o produto. Exemplos, estimativas, preços e projeções são **hipóteses**, não funcionalidades entregues, garantias comerciais ou resultados medidos. O estado técnico está em [CONTEXTO.md](../../CONTEXTO.md) e [implementation-status.md](../implementation-status.md).

## Problema e proposta

O conhecimento empresarial costuma ficar disperso em experiências individuais, conversas, documentos e sistemas. Mudanças de equipe, desligamentos, férias e aposentadorias podem interromper processos e obrigar outras pessoas a redescobrir soluções.

A KnowBack propõe preservar esse contexto em uma memória empresarial autorizada e revisável. Um colaborador registra uma situação, a IA ajuda a organizá-la como rascunho, uma pessoa revisa e aprova, e outros profissionais autorizados podem localizar o conteúdo com suas fontes. O ciclo continua com feedback e revisões.

```mermaid
flowchart LR
  A[Experiência registrada] --> B[Organização assistida por IA]
  B --> C[Revisão humana]
  C --> D[Conhecimento aprovado]
  D --> E[Pesquisa autorizada e referências]
  E --> F[Feedback e revisão]
  F --> C
```

Esse fluxo é a visão do produto; ainda não está implementado de ponta a ponta. A plataforma não deve ser usada para vigilância ou classificação individual de desempenho.

## Público e validação

O público inicial sugerido são empresas de **50 a 500 colaboradores**, com múltiplos departamentos, processos recorrentes e dificuldades de treinamento. Possíveis segmentos incluem tecnologia, indústria, agronegócio, construção, transporte, saúde administrativa, contabilidade, jurídico, varejo, educação e franquias.

A primeira hipótese de valor a testar em um piloto é: **um profissional recém-contratado consegue resolver problemas com mais autonomia e encontrar informação confiável mais rapidamente**. Medir tempo, qualidade, fontes usadas e satisfação, com autorização e sem transformar o produto em avaliação individual de desempenho.

## Exemplo ilustrativo

Um analista enfrenta uma falha de integração entre Fluig e outro sistema. Uma experiência registrada e aprovada poderia documentar sintomas, causa, procedimento e responsável pela revisão. Em uma consulta futura, o assistente deveria apontar ocorrências autorizadas, citar as versões relevantes e reconhecer quando não existir evidência suficiente.

Os exemplos de empresa, chamados, números de ocorrências e tempos mencionados na visão original são **fictícios**. Não criam registros no produto nem demonstram que uma integração com TOTVS ou Fluig exista.

## Diferenciais propostos

- Registro simples de problemas, soluções e experiência prática.
- Transferência de conhecimento e entrevistas personalizadas com revisão humana.
- Mapa de risco baseado em critérios explicáveis e corrigíveis pelos gestores.
- Onboarding e treinamento fundamentados em conhecimento autorizado.
- Identificação de dúvidas recorrentes e conteúdo a revisar.
- Integrações com ferramentas usadas pelas empresas, inclusive sistemas brasileiros, mediante autorização.

Guru, Scribe, Trainual, Slite, Notion e Glean foram citados como referências conceituais. A originalidade e o posicionamento competitivo precisam de pesquisa específica; o repositório não apresenta essa validação.

## Hipóteses comerciais

O modelo proposto é SaaS B2B com assinatura mensal ou anual. Uma proposta inicial de valores, **não aprovada nem implementada**, foi:

| Plano proposto | Colaboradores | Valor hipotético mensal |
| --- | ---: | ---: |
| Starter | Até 15 | R$ 149 |
| Professional | Até 50 | R$ 399 |
| Business | Até 150 | R$ 899 |
| Corporate | Até 500 | R$ 2.499 |
| Enterprise | Personalizado | Sob consulta |

Outra formulação anterior mencionou Free Trial, Starter, Professional, Business e Enterprise. Os nomes, limites e preços finais continuam em aberto. Custos de IA, armazenamento, atendimento, integrações e aquisição de clientes precisam ser medidos antes de definir a oferta. Não existe cobrança real ou pagamento simulado bem-sucedido.

A simulação de 1.000 empresas a R$ 500 por mês corresponde matematicamente a R$ 500 mil por mês ou R$ 6 milhões de receita bruta anual; não é previsão de vendas, lucro ou probabilidade de aquisição.

Em outro exemplo hipotético, 100 colaboradores economizando 15 minutos por dia durante 22 dias representam 550 horas por mês. A R$ 25 por hora, isso equivale a R$ 13.750 de tempo. A economia efetiva precisa ser medida e não equivale necessariamente à redução de despesas.

## MVP e evolução

O MVP pretendido reúne empresas, autenticação e permissões, registro e revisão de conhecimento, captura de texto/áudio e anexos, organização assistida, pesquisa semântica, respostas com fontes, feedback e perguntas sem resposta. A proposta de **33 dias de desenvolvimento individual** é uma estimativa otimista para protótipo, não compromisso de prazo.

Vídeo para documentação automática, manuais ilustrados, fluxogramas, simuladores, passagem de turno e integrações com Google Workspace/Drive, Microsoft Teams/SharePoint, WhatsApp Business, Slack, GitHub, Jira, Notion, TOTVS, Fluig, ServiceNow, GLPI e SAP são possibilidades futuras. Elas não estão implementadas e exigem permissão, segurança e validação próprias.

## Riscos de produto

Os riscos incluem baixa adesão dos colaboradores, respostas incorretas, conhecimento desatualizado, dificuldade de demonstrar retorno e percepção de vigilância. As respostas propostas são captura simples, fontes verificáveis, revisão periódica, pilotos mensuráveis e transparência sobre uso e acesso aos dados. Validação jurídica e de privacidade continua necessária.

## Posicionamento proposto

**Continuidade operacional e preservação do conhecimento empresarial.** A KnowBack busca transformar problemas resolvidos e procedimentos cotidianos em conhecimento recuperável, protegido e útil para quem assume o trabalho depois. Esse posicionamento deve ser validado com clientes e incubadora.
