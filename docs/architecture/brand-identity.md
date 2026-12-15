# Identidade visual da KnowBack

O arquivo oficial de referência fornecido pelo usuário é [Manual de Identidade Visual - KnowBack.pdf](../brand/Manual%20de%20Identidade%20Visual%20-%20KnowBack.pdf) (v1.0). A implementação web deve seguir as regras desse manual. O portfólio indicado é somente referência de linguagem visual para superfícies, contornos e interação; ele não substitui a marca, o logotipo ou as cores oficiais.

## Tokens oficiais

| Token | Valor | Uso |
| --- | --- | --- |
| Deep Obsidian | `#0B0F19` | Fundo primário do tema escuro. |
| Electric Indigo | `#4F46E5` | Ações, estados ativos e acento da marca. |
| Alabaster | `#FAFAFA` | Fundo padrão do tema claro. |
| Muted Slate | `#64748B` | Texto secundário, metadados e ícones de apoio. |
| Light Slate | `#94A3B8` | Bordas e divisores finos. |

Tipografia indicada: Inter para títulos e corpo; JetBrains Mono para metadados técnicos. A aplicação usa uma pilha local com fallbacks de sistema, sem requisições remotas de fontes.

## Logotipo

Os PNGs em `apps/web/public/brand/` foram extraídos das pranchas de assinatura do manual e são usados na navegação e nas telas de identidade:

- `knowback-dark.png`: assinatura para superfícies escuras.
- `knowback-light.png`: assinatura para superfícies claras.

O tema escolhe a versão correspondente. Preserve proporção e contraste; não redesenhe, distorça, adicione efeitos ou remova a área de proteção.

## Aplicação na interface

O portfólio de Rodrigo Tabaldi inspira a composição de superfícies escuras, navegação arredondada, contornos sutis, ícones lineares e transições pequenas. A KnowBack mantém seus próprios componentes, conteúdo e assinatura.

O manual pede contraste AA/AAA, linhas estruturais discretas e evita sombras projetadas, distorções do símbolo e gradientes neon saturados. Animações devem ser curtas e respeitar `prefers-reduced-motion`. Tema claro e escuro usam a mesma paleta oficial com combinações legíveis.

## Arquivos de implementação

- `apps/web/app/reference-style.css`: tokens visuais, temas, estados interativos e movimento reduzido.
- `apps/web/app/brand-logo.tsx`: seleção dos arquivos de assinatura.
- `apps/web/app/site-navigation.tsx`: navegação responsiva e menu móvel acessível por teclado.
- `apps/web/app/theme-toggle.tsx`: alternância e persistência do tema.

