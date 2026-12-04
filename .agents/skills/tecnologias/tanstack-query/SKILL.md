---
name: tanstack-query
description: >-
  Uso do TanStack Query v5 no wabazsms-app com os hooks gerados pelo Orval: QueryClient
  único com padrões do projeto, chaves só pelas funções geradas, mutações com
  invalidação, tratamento global de erro (401, toast) com meta, tipos globais pelo
  Register, staleTime, SSE gravando no cache e testes. Use ao ler ou escrever dado da
  API, configurar o QueryClient, invalidar cache, tratar erro de consulta ou mutação,
  ou ligar eventos SSE ao cache. Palavras-gatilho: useQuery, useMutation, queryKey,
  invalidateQueries, setQueryData, staleTime, retry, QueryClient, cache, SSE,
  EventSource, tempo real. Não use para o mutator HTTP e a idempotência (consumo-api).
---

# TanStack Query no wabazsms-app

## Visão geral

O cache do TanStack Query é a única fonte de dado do servidor na tela. Os hooks vêm do
Orval (`src/compartilhado/api/gerado/`); esta skill define como configurar o cliente,
invalidar, tratar erro e encaixar o SSE sem criar segunda fonte de verdade.

## Regras (faça)

- **Um `QueryClient` em `src/app/cliente-consultas.ts`,** fora de componente, com
  erro global e tentativas só para leitura com falha de rede ou 5xx.

  ```ts
  export const clienteConsultas = new QueryClient({
    queryCache: new QueryCache({ onError: (erro, consulta) => tratarErroGlobal(erro, consulta.meta) }),
    mutationCache: new MutationCache({
      onError: (erro, _v, _r, mutacao) => tratarErroGlobal(erro, mutacao.meta),
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000, // valor da spec de fundação
        retry: (tentativas, erro) => tentativas < 2 && (!(erro instanceof ErroApi) || erro.status >= 500),
      },
      mutations: { retry: false },
    },
  });
  ```

- **Tipos globais pelo `Register`**: `defaultError: ErroApi` e `meta` com
  `erroTratadoNaTela`. Assim `error` já vem tipado em todo hook.

- **Leia pelo hook gerado; opções no objeto `query`.**

  ```ts
  const pedidos = useListarPedidos(filtros, {
    query: { select: (r) => r.itens, placeholderData: keepPreviousData },
  });
  ```

- **Chave só pela função gerada** (`getListarPedidosQueryKey()`), para ler, gravar e
  invalidar. Invalidação casa por prefixo; `exact: true` restringe.

- **Toda mutação invalida o que mudou** e devolve a promessa, para o botão seguir
  carregando até a tela atualizar. `contexto.client` é o `QueryClient`.

  ```ts
  useCancelarPedido({
    mutation: {
      onSuccess: (_d, { idPedido }, _r, contexto) =>
        Promise.all([
          contexto.client.invalidateQueries({ queryKey: getObterPedidoQueryKey(idPedido) }),
          contexto.client.invalidateQueries({ queryKey: getListarPedidosQueryKey() }),
          contexto.client.invalidateQueries({ queryKey: getObterSaldoQueryKey() }),
        ]),
    },
  });
  ```

- **Erro:** 401 limpa o cache e vai para `/entrar`; o resto vira toast amigável no
  handler global, exceto quando a tela trata (`meta: { erroTratadoNaTela: true }` em
  formulário, que mostra no campo).

- **SSE grava no cache; a tela lê pelo hook.** Detalhe com `setQueryData` (dado
  validado pelo esquema gerado, objeto novo); listas e saldo com `invalidateQueries`;
  ao (re)conectar, invalide o detalhe; feche ao terminar e ao desmontar.

  ```ts
  fonte.addEventListener('message', (evento) => {
    const r = esquemaPedido.safeParse(JSON.parse(evento.data));
    if (!r.success) return void queryClient.invalidateQueries({ queryKey: getObterPedidoQueryKey(id) });
    queryClient.setQueryData(getObterPedidoQueryKey(id), r.data);
    void queryClient.invalidateQueries({ queryKey: getListarPedidosQueryKey() });
  });
  return () => fonte.close();
  ```

- **`queryClient.clear()`** ao trocar de organização e ao sair.

- **Teste com `QueryClient` novo por teste e `retry: false`**, num `wrapper` com
  `QueryClientProvider`.

## Anti-padrões (não faça)

- Chave escrita à mão: a invalidação deixa de alcançar.

  ```ts
  // errado
  queryClient.invalidateQueries({ queryKey: ['pedidos'] });
  ```

- Copiar `data` para `useState` ou Context.
- Mutar dado no cache.

  ```ts
  // errado
  queryClient.setQueryData(chave, (antigo) => { antigo!.status = 'expirado'; return antigo; });
  ```

- `retry` em mutação, atualização otimista em operação de dinheiro.
- `refetchInterval` para acompanhar pedido quando o SSE existe; `EventSource` por linha
  de tabela.
- `getQueryData` no corpo do componente (não reage).
- Toast no handler global e erro no campo ao mesmo tempo.
- `QueryClient` criado dentro de componente.
- `fetch` ou `useQuery` com `queryFn` própria para rota que o Orval já gera.

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/tanstack-query.md`
- Guia do Orval: `../wabazsms-docs/guias/tecnologias/orval.md`
- PRD do produto: `../wabazsms-docs/prd.md` (ADR-009, ADR-010, RNF-03, RNF-13)
- Constituição: `.agents/rules/AGENTS.md` (seção 9)
- Skills relacionadas: `consumo-api`, `formularios-erros`, `arquitetura`,
  `tecnologias/orval`, `tecnologias/react`
