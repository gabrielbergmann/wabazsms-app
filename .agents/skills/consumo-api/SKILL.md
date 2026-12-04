---
name: consumo-api
description: >-
  Como o wabazsms-app conversa com a API: só pelo cliente gerado pelo Orval e pelos
  hooks do TanStack Query, mutator cliente-http.ts (cookie, Idempotency-Key, Problem
  Details), chaves de consulta geradas, invalidação após mutação, Idempotency-Key em
  compra, recarga e publicação, SSE do status do pedido atualizando o cache, e
  tratamento de 401, 403 e 429. Use ao buscar ou enviar dado à API, criar hook de
  dados, invalidar cache, acompanhar pedido em tempo real, regenerar o cliente ou
  tratar erro HTTP. Palavras-gatilho: fetch, useQuery, useMutation, Orval, api:gerar,
  queryKey, invalidar, SSE, EventSource, tempo real, Idempotency-Key, 429, retry.
---

# Consumo da API no wabazsms-app

## Visão geral

O contrato da API é o OpenAPI; o Orval gera tipos, esquemas Zod e hooks do TanStack
Query em `src/compartilhado/api/gerado/` (ADR-010). Toda leitura e escrita passa por
eles, e o único código HTTP escrito à mão é o mutator `cliente-http.ts`. Assim rota,
campo e tipo nunca são inventados: se não está no cliente gerado, não existe.

## Regras (faça)

- **Contrato novo ou alterado: regenere.** Rode `pnpm api:gerar` e use o que saiu.
  Se a rota ou o campo de que a tela precisa não existe no gerado, pare e pergunte (a
  mudança é na API, não no app). Configuração no guia
  `../wabazsms-docs/guias/tecnologias/orval.md`.

- **Um mutator para tudo.** O `cliente-http.ts` faz: endereço base de
  `VITE_API_URL`, `credentials: 'include'`, `Idempotency-Key` quando informada,
  conversão de Problem Details em `ErroApi` (skill `formularios-erros`).

  ```ts
  // src/compartilhado/api/cliente-http.ts
  export async function clienteHttp<T>(
    config: { url: string; method: string; params?: Record<string, unknown>; data?: unknown; signal?: AbortSignal; headers?: HeadersInit },
    opcoes?: { chaveIdempotencia?: string },
  ): Promise<T> {
    const cabecalhos = new Headers(config.headers);
    if (config.data !== undefined) cabecalhos.set('Content-Type', 'application/json');
    if (opcoes?.chaveIdempotencia) cabecalhos.set('Idempotency-Key', opcoes.chaveIdempotencia);

    let resposta: Response;
    try {
      resposta = await fetch(montarUrl(config.url, config.params), {
        method: config.method,
        headers: cabecalhos,
        body: config.data === undefined ? undefined : JSON.stringify(config.data),
        credentials: 'include',
        signal: config.signal,
      });
    } catch (causa) {
      throw ErroApi.semConexao(causa);
    }
    if (!resposta.ok) throw await ErroApi.deResposta(resposta); // lê application/problem+json
    return (resposta.status === 204 ? undefined : await resposta.json()) as T;
  }
  ```

  A assinatura exata que o Orval espera do mutator depende da versão: confira no guia.

- **Leitura pelo hook gerado; composição num hook da funcionalidade.** Quando a tela
  precisa ajustar o dado (selecionar, juntar), crie um hook em `hooks/` que envolve o
  gerado. Os nomes abaixo são ilustrativos; os reais vêm do `operationId`.

  ```ts
  // src/funcionalidades/pedidos/hooks/use-pedidos-em-andamento.ts
  export function usePedidosEmAndamento() {
    return useListarPedidos({ status: 'aguardando_codigo' }, { query: { select: (r) => r.itens } });
  }
  ```

- **Chave de consulta só pela função gerada.** O Orval gera `getXxxQueryKey`; use-a
  para invalidar, ler e gravar no cache. Nunca escreva o array à mão.

- **Toda mutação invalida o que mudou.** Pense em quem exibe o dado afetado.

  ```ts
  const comprar = useCriarPedido({
    mutation: {
      onSuccess: (pedido) => {
        queryClient.invalidateQueries({ queryKey: getListarPedidosQueryKey() });
        queryClient.invalidateQueries({ queryKey: getObterSaldoQueryKey() }); // reserva mexe no saldo
        navegar(`/pedidos/${pedido.id}`);
      },
    },
  });
  ```

  | Mutação | Invalidar no mínimo |
  |---|---|
  | Comprar número, cancelar pedido | lista de pedidos, detalhe do pedido, saldo |
  | Recarga confirmada (via SSE, notificação ou consulta) | saldo, extrato |
  | Publicar landing | lista de landings, saldo, extrato |
  | Convite, perfil, remoção de membro | lista da equipe |
  | Trocar organização | **tudo** (`queryClient.clear()`, skill `arquitetura`) |

- **`Idempotency-Key` em toda chamada que movimenta dinheiro (RF-API-06,
  RNF-13).** No app: compra de número, recarga Pix e publicação de landing, e
  qualquer outra operação em que o contrato declare o cabeçalho. Gere a chave
  **uma vez por intenção do usuário** (ao abrir a confirmação) e reutilize-a se ele
  tentar de novo; descarte-a só depois de sucesso ou ao fechar a confirmação.

  ```tsx
  const [chaveIdempotencia, definirChave] = useState<string | null>(null);

  function abrirConfirmacao() {
    definirChave(crypto.randomUUID()); // formato conforme o contrato
  }

  comprar.mutate({ data: { nivel } }, /* repassada ao mutator */);
  ```

  Como a chave chega ao mutator (opção do hook gerado ou parâmetro de cabeçalho no
  OpenAPI) depende do contrato e da configuração do Orval; siga o guia.

- **Nada de nova tentativa automática em mutação, nem em 4xx.** Configure o
  `QueryClient` para tentar de novo só leituras com falha de rede ou 5xx.

  ```ts
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: (tentativas, erro) =>
          tentativas < 2 && (!(erro instanceof ErroApi) || erro.status >= 500),
      },
      mutations: { retry: false },
    },
  });
  ```

- **401, 403 e 429.**
  - 401: tratamento global (limpa cache, vai para a entrada). Skill `seguranca`.
  - 403: mensagem amigável da API; sessão mantida.
  - 429 (RNF-06): mensagem "Muitas tentativas. Aguarde um pouco e tente de novo."; se
    vier `Retry-After`, desabilite o botão até lá. Nunca repita em laço.

- **Status do pedido em tempo real por SSE (ADR-009, RNF-03).** Um único utilitário
  `compartilhado/api/sse.ts` abre o `EventSource` com `withCredentials: true` e o
  hook da funcionalidade grava o evento no cache do detalhe e invalida a lista. A tela
  continua lendo pelo hook gerado do detalhe. Caminho e formato dos eventos vêm da
  spec da API; não invente nomes de evento.

  ```ts
  // src/funcionalidades/pedidos/hooks/use-status-pedido-tempo-real.ts
  export function useStatusPedidoTempoReal(idPedido: string, ativo: boolean) {
    const queryClient = useQueryClient();
    useEffect(() => {
      if (!ativo) return;
      const fonte = abrirFluxoEventos(caminhoEventosPedido(idPedido)); // caminho do contrato
      fonte.addEventListener('message', (evento) => {
        const pedido = esquemaPedido.parse(JSON.parse(evento.data)); // esquema gerado
        queryClient.setQueryData(getObterPedidoQueryKey(idPedido), pedido);
        queryClient.invalidateQueries({ queryKey: getListarPedidosQueryKey() });
        if (pedidoTerminou(pedido)) queryClient.invalidateQueries({ queryKey: getObterSaldoQueryKey() });
      });
      return () => fonte.close();
    }, [idPedido, ativo, queryClient]);
  }
  ```

  Regras do SSE: feche a conexão ao sair da tela e quando o pedido terminar
  (concluído, cancelado, expirado); valide o evento com o esquema gerado; ao
  reconectar, invalide o detalhe para não perder evento; não abra um `EventSource`
  por linha de tabela.

## Anti-padrões (não faça)

- `fetch`, `axios` ou `EventSource` soltos em componente ou página.

  ```tsx
  // errado
  useEffect(() => { fetch('/v1/pedidos').then((r) => r.json()).then(setPedidos); }, []);
  ```

- Escrever à mão tipo, rota ou campo que deveria vir do Orval
  (`type Pedido = { id: string; codigo?: string }`).
- Chave de consulta literal (`queryKey: ['pedidos']`): não casa com a gerada e a
  invalidação falha em silêncio.
- Consulta periódica (`refetchInterval`) para acompanhar pedido, quando o SSE existe.
- Gerar `Idempotency-Key` dentro do `mutationFn` ou a cada clique.
- Atualizar o saldo "na mão" somando valores no cache; invalide e deixe a API dizer.
- Esquecer de invalidar o saldo depois de compra, cancelamento, recarga ou publicação.
- Editar arquivos em `src/compartilhado/api/gerado/`.

## Referências

- Constituição: `.agents/rules/AGENTS.md` (seções 3 e 9)
- PRD do produto: `../wabazsms-docs/prd.md` (RF-API-06, RF-PED-03, RF-PED-04,
  RF-PED-11, RNF-03, RNF-06, RNF-13, ADR-009, ADR-010, ADR-017)
- Guias: `../wabazsms-docs/guias/tecnologias/orval.md`,
  `../wabazsms-docs/guias/tecnologias/tanstack-query.md`,
  `../wabazsms-docs/guias/tecnologias/zod.md`
- Skills relacionadas: `formularios-erros`, `seguranca`, `arquitetura`
