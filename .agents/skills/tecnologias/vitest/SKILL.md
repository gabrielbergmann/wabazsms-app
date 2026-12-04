---
name: vitest
description: >-
  Testes unitários e de componente com Vitest 5, jsdom, Testing Library e MSW 3 no
  wabazsms-app, com cobertura v8 e limiar de 80%. Use ao escrever ou corrigir arquivo
  *.spec.ts ou *.spec.tsx, configurar o vite.config.ts de testes, simular a API em
  teste, medir cobertura, testar hook, utilitário, formulário, mutator ou componente.
  Não use para testes de ponta a ponta no navegador (skill playwright).
---

# Vitest (testes unitários do app)

## Visão geral

Todo hook, utilitário e componente com lógica tem teste ao lado (`x.tsx` e
`x.spec.tsx`), rodado pelo `pnpm check` com cobertura mínima de 80%. Versões de
02/12/2026: `vitest` 5.1.2, `jsdom` 31.0.1, `@testing-library/react` 16.3.3,
`@testing-library/jest-dom` 8.0.0, `msw` 3.0.8.

## Regras (faça)

- Configure no `vite.config.ts` (mesmos plugins do build), com `jsdom`, setup único e
  cobertura que **inclui** todo `src/` e exclui o gerado pelo Orval. Sem
  `coverage.include`, arquivo sem teste nem aparece no total.

  ```ts
  /// <reference types="vitest/config" />
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/testes/configurar-testes.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/compartilhado/api/gerado/**', 'src/**/*.spec.{ts,tsx}', 'src/testes/**', 'src/main.tsx'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
  ```

- Importe `describe`, `it`, `expect`, `vi` de `vitest` (`globals` é `false`). Por isso o
  setup chama `cleanup()` da Testing Library e carrega `@testing-library/jest-dom/vitest`.

  ```ts
  beforeAll(() => servidor.listen({ onUnhandledFrame: 'error' }));
  afterEach(() => { cleanup(); servidor.resetHandlers(); });
  afterAll(() => servidor.close());
  ```

- Simule a API com **MSW** (`setupServer` de `msw/node`; `http` e `HttpResponse` de
  `msw/http`), para o `cliente-http.ts` real rodar. Requisição sem handler falha
  (`onUnhandledFrame: 'error'`). Reaproveite os handlers `*.msw.ts` gerados pelo Orval.

  ```ts
  servidor.use(
    http.post('*/carteira/recargas', () =>
      HttpResponse.json({ detail: 'O valor mínimo da recarga é R$ 10,00.' }, { status: 422 }),
    ),
  );
  ```

- Consulte a tela como o usuário: `getByRole`, `getByLabelText`, `getByText`; interaja
  com `userEvent.setup()`; espere com `findBy*`.
- Crie um `QueryClient` novo por teste com `retry: false` (utilitário
  `renderizarComProvedores`).
- Teste os casos de erro: Problem Details com mensagem amigável, 401, 204 sem corpo,
  falha de rede, valores em centavos e datas em `America/Sao_Paulo` (relógio com
  `vi.useFakeTimers()` + `vi.setSystemTime()`).
- Rode `vitest run --coverage` (no `pnpm check`) e relate o resultado fielmente.

## Anti-padrões (não faça)

- Mock manual do `fetch` ou do mutator — pula justamente o código a testar.

  ```ts
  // errado
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => ({}) }));
  ```

- `expect(promessa).resolves...` sem `await` (falha na v5) e `vi.mock` dentro de
  `describe`/`it` (lança erro na v5).
- Contar o código gerado pelo Orval na cobertura.
- `getByTestId` como primeira escolha, ou seletor por classe CSS.
- `QueryClient` compartilhado entre testes.
- Rede real: API de produção, provedores, Mercado Pago, Meta ou chave de IA.
- Baixar o limiar de 80% para "passar" o `pnpm check`.

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/vitest.md`
- PRD: `../wabazsms-docs/prd.md` (RNF-12, ADR-014)
- Skills relacionadas: `.agents/skills/tecnologias/orval/`,
  `.agents/skills/tecnologias/playwright/`, `.agents/skills/formularios-erros/`,
  `.agents/skills/tecnologias/react-router/`
