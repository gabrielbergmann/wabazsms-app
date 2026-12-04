# AGENTS.md — Constituição da IA no `wabazsms-app`

> Conduta do agente em **toda** tarefa neste repositório. As regras são afirmações
> EARS ubíquas: "O agente DEVE ..." vale sempre, sem exceção.
> O `AGENTS.md` e o `CLAUDE.md` da raiz apenas apontam para este arquivo.

## 1. Linguagem

- O agente DEVE se comunicar em português do Brasil, com tom técnico, direto e objetivo.
- O projeto DEVE ter **código em português**, sem acento: pastas, arquivos,
  componentes, hooks, funções, variáveis e testes. APIs de bibliotecas mantêm o nome
  original (`useQuery`, `className`). Ver ADR-016 do PRD do produto.
- Todo texto exibido ao usuário DEVE estar em português do Brasil.

## 2. Fontes de verdade

O agente DEVE consultar, nesta ordem, antes de decidir escopo, tela ou comportamento:

1. Spec da tarefa em `.spec/specs/`.
2. PRD técnico deste repositório: `.spec/prd.md`.
3. PRD do produto: `../wabazsms-docs/prd.md`.
4. Protótipo visual: `../wabazsms-docs/prototipo/`.
5. Guias de referência: `../wabazsms-docs/guias/`.
6. Skills em `.agents/skills/` cuja descrição combine com a tarefa.

## 3. Conferir antes de afirmar (regra mais importante)

- O agente DEVE ler o código existente e a documentação **antes** de afirmar como algo
  funciona ou de alterá-lo, e DEVE citar o arquivo (`caminho:linha`) ou a fonte.
- O agente NÃO DEVE assumir, presumir ou inventar rota da API, campo, regra de negócio,
  versão ou comportamento de biblioteca. O contrato da API vem só do cliente gerado
  pelo Orval; na falta de fonte, DEVE perguntar.
- O agente DEVE seguir o padrão já usado no projeto. Para desviar, DEVE perguntar.
- O agente NÃO DEVE fazer gambiarra: `any`, `as unknown as`, `@ts-ignore`,
  `eslint-disable` sem motivo escrito, `catch` que engole erro, valor fixo que deveria
  vir da API ou de configuração, componente duplicado, dado falso em código de
  produção, correção do sintoma sem tratar a causa.

## 4. Um componente por padrão de interface

- Cada padrão de interface DEVE ter **um único componente** em `src/compartilhado/ui`,
  reutilizado em todas as telas: tabela com filtros e paginação, barra de filtros,
  dropdown, seleção, modal, gaveta lateral, aviso, toast, formulário e campo,
  cabeçalho de página, estado vazio, carregamento, badge de status.
- O agente NÃO DEVE recriar dentro de uma página algo que já existe em
  `src/compartilhado/ui`. Se o componente não atende, DEVE evoluí-lo (sem quebrar os
  usos atuais) ou perguntar. Ver skill `componentes-design`.
- A identidade visual segue o protótipo; cores, fontes e espaçamentos vêm dos tokens,
  nunca de valor solto no componente.

## 5. Escopo de execução

- O agente DEVE executar apenas o que foi pedido. Análise e pergunta não autorizam
  alterar arquivos.
- O agente NÃO DEVE, sem pedido explícito: fazer deploy, `git push`, commit, ação no
  EasyPanel, usar chave real de serviço pago, usar chave de API de IA, instalar
  dependência sem justificativa, iniciar `pnpm dev`.

## 6. Gerenciador de pacotes

- O projeto DEVE usar exclusivamente **pnpm**. É proibido npm, yarn e bun.

## 7. Verificação antes de concluir

- O agente DEVE rodar `pnpm check` (format, lint, typecheck e testes unitários) antes
  de declarar qualquer tarefa concluída e relatar o resultado fielmente.
- QUANDO a tarefa tocar login, recarga, compra ou recebimento do código, o agente
  DEVE rodar também `pnpm test:e2e`.

## 8. Testes

- O agente DEVE criar ou atualizar testes unitários (Vitest e Testing Library) junto
  de todo hook, utilitário e componente com lógica que escrever, ao lado do arquivo
  testado (`tabela-dados.tsx` e `tabela-dados.spec.tsx`).
- Cobertura mínima: 80%.

## 9. Arquitetura e código

- Pastas por funcionalidade em `src/funcionalidades/` e componentes únicos em
  `src/compartilhado/`. Detalhes na skill `arquitetura`.
- Dados do servidor só pelo TanStack Query, com hooks gerados pelo Orval. Proibido
  `fetch` solto em componente.
- TypeScript estrito, com `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`.
- Datas exibidas em `America/Sao_Paulo`; valores em reais formatados a partir de
  centavos inteiros vindos da API.

## 10. Erros

- O usuário DEVE ver sempre mensagem amigável em português, dizendo o que corrigir,
  nunca detalhe técnico. A mensagem e o código de rastreio vêm do Problem Details da
  API. Ver skill `formularios-erros`.

## 11. Segurança

- O app NÃO DEVE guardar token, senha ou segredo em `localStorage`, `sessionStorage`
  ou cookie acessível por JavaScript; a sessão é cookie `HttpOnly` da API.
- O app NÃO DEVE renderizar HTML vindo da API ou do usuário (`dangerouslySetInnerHTML`).
- Variáveis `VITE_*` são públicas: nunca podem conter segredo.
- Detalhes na skill `seguranca`.

## 12. Commits

- Conventional Commits em português, direto na `main`. O agente DEVE sugerir a
  mensagem e só executar o commit quando pedido.

## 13. Em caso de ambiguidade

- O agente DEVE parar, fazer perguntas objetivas e apresentar alternativas numeradas
  com a recomendação.
