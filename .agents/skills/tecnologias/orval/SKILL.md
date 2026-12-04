---
name: orval
description: >-
  Geração do cliente da API com Orval 8 no wabazsms-app: orval.config.ts com cliente
  react-query sobre fetch, modo tags-split, esquemas Zod em projeto separado, mutator
  cliente-http.ts (credentials include, Idempotency-Key, Problem Details em ErroApi) e
  regeneração com pnpm api:gerar. Use ao consumir endpoint, criar hook de consulta ou
  mutação, mudar o contrato da API, regenerar o cliente, mexer no cliente-http.ts,
  tratar erro da API ou usar mocks gerados. Não use para regras de cache e invalidação
  em si (skill tanstack-query) nem para rotas (skill react-router).
---

# Orval (cliente gerado do OpenAPI)

## Visão geral

ADR-010: o contrato vem do OpenAPI da API. O Orval 8.51.0 gera em
`src/compartilhado/api/gerado/` os modelos, os hooks do TanStack Query e os esquemas
Zod; toda requisição passa pelo mutator `src/compartilhado/api/cliente-http.ts`. Ninguém
escreve tipo de resposta nem URL da API à mão.

## Regras (faça)

- Regenere com `pnpm api:gerar` sempre que a API mudar e rode `pnpm check`; corrija as
  telas que o `typecheck` apontar. Commit do gerado junto com as correções.
- Mantenha dois projetos no `orval.config.ts`, cada um em **pasta própria** (com
  `clean: true`, pasta compartilhada faz um apagar o outro):

  ```ts
  wabazsms: {
    input: { target: ENTRADA },
    output: {
      mode: 'tags-split', client: 'react-query', httpClient: 'fetch',
      target: 'src/compartilhado/api/gerado/hooks',
      schemas: 'src/compartilhado/api/gerado/modelos',
      clean: true, formatter: 'prettier',
      mock: { generators: [{ type: 'msw' }, { type: 'faker' }] },
      override: {
        mutator: { path: 'src/compartilhado/api/cliente-http.ts', name: 'clienteHttp' },
        fetch: { includeHttpResponseReturnType: false },
        query: { useQuery: true, useMutation: true, signal: true },
      },
    },
  },
  wabazsmsZod: {
    input: { target: ENTRADA },
    output: { mode: 'tags-split', client: 'zod', target: 'src/compartilhado/api/gerado/zod',
      fileExtension: '.zod.ts', clean: true, formatter: 'prettier', override: { zod: { version: 4 } } },
  },
  ```

- O mutator tem a assinatura de fetch `<T>(url: string, options: RequestInit) => Promise<T>`,
  sempre com `credentials: 'include'`, e **lança `ErroApi`** a partir do Problem Details
  em resposta não-OK. Exporte `ErrorType<E> = ErroApi` para os hooks tiparem o erro.

  ```ts
  const resposta = await fetch(`${URL_API}${url}`, { ...options, credentials: 'include' });
  if (!resposta.ok) throw await paraErroApi(resposta);
  ```

- Em recarga e compra, mande `Idempotency-Key` **por intenção do usuário**, pelo campo
  `request` do hook; gere nova chave só após sucesso.

  ```tsx
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const recarga = useCriarRecarga({
    request: { headers: { 'Idempotency-Key': chave } },
    mutation: { onSuccess: () => setChave(crypto.randomUUID()) },
  });
  ```

- Invalide com as fábricas geradas (`get<Op>QueryKey()`), e no roteador use
  `get<Op>QueryOptions()` com `queryClient.query()`.
- Use o Zod gerado (`*.zod.ts`, nomes em PascalCase na v8) como base dos formulários; as
  mensagens em português continuam nossas.
- Nos testes, reaproveite `*.msw.ts` e `*.faker.ts` com o `setupServer` do Vitest.

## Anti-padrões (não faça)

- Editar arquivo em `gerado/` ou guardar arquivo escrito à mão lá dentro (`clean` apaga).
- `fetch` solto em componente, hook ou loader.

  ```ts
  // errado
  const r = await fetch('/api/pedidos', { credentials: 'include' });
  ```

- Gerar a `Idempotency-Key` dentro do mutator a cada chamada (reenvio vira cobrança
  dupla).
- Configurar `baseUrl` no Orval **e** prefixar no mutator (URL duplicada).
- Tipo de resposta ou chave de consulta escritos à mão.
- `input.unsafeDisableValidation` para "fazer passar"; corrija o OpenAPI na API.
- Guardar segredo em `VITE_*` (é público no bundle).

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/orval.md`
- PRD: `../wabazsms-docs/prd.md` (ADR-010, ADR-017, RNF-13)
- Skills relacionadas: `.agents/skills/tecnologias/tanstack-query/`,
  `.agents/skills/consumo-api/`, `.agents/skills/formularios-erros/`,
  `.agents/skills/tecnologias/vitest/`
