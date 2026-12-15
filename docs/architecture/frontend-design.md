# Frontend e identidade visual — início

A rota `/area` consulta `/api/identity/session` e permite logout; exige habilitação da identidade e não representa um workspace funcional. Os testes Playwright simulam a API para esses estados. A checagem automatizada axe cobre as páginas existentes e o tema claro nos viewports desktop e mobile, sem substituir avaliação manual nem tecnologias assistivas.

A página de conta permite criar empresa por meio de `/api/organizations`, encaminhado à API NestJS; nome e identificador são validados no servidor, e a sessão é obrigatória. A listagem de empresas e o restante do onboarding não estão implementados. Os testes de navegador simulam as respostas, enquanto a rota foi testada separadamente com PostgreSQL e sessão reais.

A página `/verify-email` remove o token da barra de endereço após carregamento e só envia a confirmação mediante interação; usa `no-referrer` e `no-store`. A requisição inicial ainda pode aparecer em logs de infraestrutura e precisa de política de redação. O navegador foi testado com API simulada, sem entrega real de e-mail ponta a ponta.

Continuação: a landing oferece temas claro e escuro com preferência no armazenamento local; o tema também é restaurado nas demais páginas. Existe uma tela de entrada controlada por `NEXT_PUBLIC_IDENTITY_ENABLED=true` no build, com proxy Next.js de `/api/identity/*` para `API_INTERNAL_ORIGIN` (padrão local `http://127.0.0.1:3001`). Para autenticar de fato, a API precisa estar configurada e o `WEB_ORIGIN` deve coincidir com a origem do navegador. O formulário chama as rotas reais de login e logout, mas a área de trabalho ainda não existe. O teste Playwright da tela simula a API; não comprova a integração ponta a ponta com a sessão real. O conteúdo ainda não tem tradução em inglês.

A página pública em `apps/web/app/page.tsx` apresenta o problema e a visão do produto, identificando explicitamente funcionalidades ainda em desenvolvimento. Seus links navegam para seções existentes; não há dados empresariais fictícios, pagamento ou telas simuladas.

As bases de estilo estão em `apps/web/app/styles.css`, `theme.css` e `reference-style.css`. A direção visual de referência é o [portfólio de Rodrigo Tabaldi](https://portifoliorodrigotabaldi.vercel.app/): superfícies quase pretas e azul-marinho, detalhes azuis, bordas discretas, cartões arredondados e ícones lineares. A KnowBack mantém sua própria marca e conteúdo. Há temas claro e escuro, layout responsivo, ícones Lucide, foco visível, link para conteúdo principal e respeito a movimento reduzido. A tipografia utiliza fontes de sistema, sem carregar fontes remotas. Ainda não há uma biblioteca completa de componentes compartilhados; tradução e seleção de idioma continuam pendentes.

O teste `pnpm --filter @knowback/web test:e2e` usa Playwright em tamanhos desktop e mobile. Ele verifica navegação, transbordamento horizontal e acesso por teclado ao conteúdo principal; não substitui auditoria completa de acessibilidade. Tailwind, shadcn/ui, TanStack Query, formulários, áreas autenticadas, faturamento e as outras páginas solicitadas ainda não foram integrados. Não prometer funcionalidades ou planos enquanto suas APIs e políticas de autorização não estiverem prontas.

## Identidade visual oficial

A especificação visual e o logotipo foram atualizados para seguir o manual [manual oficial da marca](../brand/Manual%20de%20Identidade%20Visual%20-%20KnowBack.pdf) v1.0 fornecido pelo usuário. Consulte [`brand-identity.md`](brand-identity.md) para os tokens, regras e arquivos do logo. O portfólio de referência influencia somente superfícies, bordas e interações. A navegação responsiva, os estados hover/focus e as microanimações respeitam `prefers-reduced-motion`.
