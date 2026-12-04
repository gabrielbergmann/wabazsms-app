---
name: convencoes
description: >-
  Convenções de código do wabazsms-app: nomes em português sem acento, arquivos em
  kebab-case, componentes em PascalCase, hooks, testes ao lado do arquivo, textos da
  interface em pt-BR, formatação de dinheiro (centavos para reais) e de datas no fuso
  America/Sao_Paulo, Conventional Commits e pnpm check. Use ao nomear arquivo,
  componente, hook, função ou variável, ao exibir valor em reais ou data, ao escrever
  texto de tela, ao sugerir mensagem de commit ou ao concluir uma tarefa. Palavras-gatilho:
  nome, renomear, formatar valor, centavos, reais, data, fuso, commit, pnpm check.
---

# Convenções do wabazsms-app

## Visão geral

Código em português sem acento (ADR-016), APIs de bibliotecas com o nome original, e
uma única forma de formatar dinheiro e data. O objetivo é que qualquer arquivo pareça
escrito pela mesma pessoa e que nenhum valor apareça formatado de dois jeitos.

## Regras (faça)

- **Nomes.**

  | O quê | Padrão | Exemplo |
  |---|---|---|
  | Pasta e arquivo | kebab-case, português | `tabela-dados.tsx`, `use-filtros-url.ts` |
  | Componente | PascalCase, português | `TabelaDados`, `CabecalhoPagina` |
  | Página | `Pagina` + nome | `PaginaExtrato` em `pagina-extrato.tsx` |
  | Hook | `use` + PascalCase | `useFiltrosUrl`, `useStatusPedidoTempoReal` |
  | Função | verbo no infinitivo | `formatarDinheiro`, `reaisParaCentavos` |
  | Booleano | `esta`/`tem`/`pode` | `estaCarregando`, `podeCancelar` |
  | Esquema Zod | `esquema` + nome | `esquemaRecarga` |
  | Tipo | PascalCase | `FiltrosPedidos` |
  | Teste | `.spec.tsx` ao lado | `tabela-dados.spec.tsx` |

  APIs de bibliotecas continuam como são: `useQuery`, `className`, `onClick`,
  `queryKey`. Props de componente próprio em português: `aoConfirmar`, `estaAberto`,
  `titulo`.

- **Um componente por arquivo, exportação nomeada.** Facilita busca e refatoração.

  ```tsx
  // src/compartilhado/ui/estado-vazio.tsx
  export function EstadoVazio({ titulo, descricao, acao }: PropsEstadoVazio) { /* ... */ }
  ```

- **Texto de tela em português do Brasil**, direto, dizendo o que fazer. Sem jargão
  técnico, sem inglês, sem identificador interno. Termos do Glossário do PRD
  (pedido, nível, reserva, carteira, WABA, BM) são usados como estão lá.

- **Dinheiro: centavos inteiros na API, reais só na tela.** Valores chegam e saem
  em centavos (Restrições e ADR-006 do PRD). Converta só em
  `compartilhado/utilitarios/dinheiro.ts`.

  ```ts
  // src/compartilhado/utilitarios/dinheiro.ts
  const formatador = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  export function formatarDinheiro(centavos: number): string {
    return formatador.format(centavos / 100); // 150000 -> "R$ 1.500,00"
  }

  /** "1.234,56" ou "1234,5" -> 123456. Sem ponto flutuante na conversão. */
  export function reaisParaCentavos(texto: string): number | null {
    const limpo = texto.replace(/[^\d,]/g, '');
    const [inteiro = '', decimal = ''] = limpo.split(',');
    if (!/^\d+$/.test(inteiro) || decimal.length > 2) return null;
    return Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'));
  }
  ```

  O tipo exato do campo em centavos no JSON (número ou texto, por ser `bigint` na API)
  vem do contrato gerado. Se vier como texto, converta numa função única aqui, não em
  cada tela.

- **Datas no fuso `America/Sao_Paulo`, sempre por utilitário.** A API envia
  data e hora; a tela exibe no fuso de São Paulo, independente do fuso da máquina.

  ```ts
  // src/compartilhado/utilitarios/datas.ts
  const dataHora = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
  });
  export const formatarDataHora = (iso: string) => dataHora.format(new Date(iso));
  ```

  Nos testes, fixe a data com `vi.setSystemTime` e confira a saída em São Paulo.

- **Números em colunas com algarismos tabulares** (classe equivalente a `.num` do
  protótipo) e identificadores em fonte mono (`.mono`), para alinhar valores.

- **Commits: Conventional Commits em português, direto na `main`.** Sugira a
  mensagem; só execute o commit quando o Gabriel pedir.

  ```
  feat(carteira): exibe extrato com filtros e exportação CSV
  fix(pedidos): atualiza o código recebido pelo SSE sem recarregar a página
  refactor(ui): adiciona ordenação opcional na TabelaDados
  ```

- **Antes de dizer "pronto": `pnpm check`.** Format, lint, typecheck e testes
  unitários. Relate o resultado como saiu. Se a tarefa tocou login, recarga, compra ou
  recebimento do código, rode também `pnpm test:e2e`.

- **Só pnpm.** Nada de npm, yarn ou bun, nem em instrução para o usuário.

## Anti-padrões (não faça)

- Formatar dinheiro ou data dentro do componente. Gera "R$ 15,0", "15.00" e horários
  em UTC espalhados.

  ```tsx
  // errado
  <td>R$ {(pedido.valorCentavos / 100).toFixed(2)}</td>
  <td>{new Date(pedido.criadoEm).toLocaleString()}</td>
  ```

- Converter reais para centavos com ponto flutuante (`Math.round(valor * 100)` sobre
  `parseFloat`). Use `reaisParaCentavos`.
- Misturar idiomas no mesmo nome (`useOrderStatus`, `listaUsers`) ou usar acento em
  identificador (`funçãoPreço`).
- `export default` em componente (exceto onde a biblioteca exige, como módulo de rota
  `lazy`), barris `index.ts` que reexportam tudo, ou dois componentes no mesmo arquivo.
- Declarar tarefa concluída sem rodar `pnpm check`, ou dizer que passou sem ter rodado.
- Fazer commit, `git push` ou `pnpm dev` sem pedido explícito.

## Referências

- Constituição: `.agents/rules/AGENTS.md` (seções 1, 6, 7, 8, 12)
- PRD do produto: `../wabazsms-docs/prd.md` (Restrições, ADR-006, ADR-014, ADR-016)
- Guias: `../wabazsms-docs/guias/tecnologias/typescript-eslint-prettier.md`,
  `../wabazsms-docs/guias/tecnologias/node-pnpm.md`,
  `../wabazsms-docs/guias/tecnologias/vitest.md`
- Skills relacionadas: `arquitetura`, `formularios-erros`
