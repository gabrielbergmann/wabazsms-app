---
name: react-router
description: >-
  Padrões do React Router 8 em modo de dados no wabazsms-app: createBrowserRouter,
  rotas aninhadas, layouts, lazy por funcionalidade, proteção por sessão e por perfil
  com middleware, ErrorBoundary e pré-carga do cache do TanStack Query em loader. Use ao
  criar ou alterar rotas, layouts, menus, redirecionamentos, guarda de rota, permissão
  por perfil (Admin, Operador, Financeiro, Super Admin, Suporte), navegação, parâmetros
  de URL ou testes de rota. Não use para o site comercial pré-renderizado (skill
  react-router-prerender do wabazsms-landing) nem para chamadas à API (skill orval).
---

# React Router (app, modo de dados)

## Visão geral

O app é SPA em **modo de dados** do React Router 8.5.3: árvore de objetos de rota em
`src/app/roteador.tsx`, `RouterProvider` em `src/main.tsx`. O roteador decide **qual
tela** e **quem pode entrar**; os **dados** são do TanStack Query com hooks do Orval.

## Regras (faça)

- Importe tudo de `react-router`, exceto `RouterProvider`, que vem de `react-router/dom`.
  O pacote `react-router-dom` não existe mais na v8.

  ```tsx
  import { createBrowserRouter, redirect, Outlet } from 'react-router';
  import { RouterProvider } from 'react-router/dom';
  ```

- Use rota **sem `path`** para layout (público, autenticado) e `<Outlet />` dentro dele.
  Cada tela de funcionalidade entra por `lazy`, para dividir o bundle.

  ```tsx
  {
    Component: LayoutAutenticado,
    middleware: [exigirSessao],
    children: [
      { index: true, lazy: () => import('../funcionalidades/painel/rota-inicio') },
      { path: 'pedidos', lazy: () => import('../funcionalidades/pedidos/rota-pedidos') },
    ],
  }
  ```

- Proteja por **middleware**, não por componente guarda. `exigirSessao` busca a sessão
  com `clienteQuery.query(get<Sessao>QueryOptions())`, guarda em `createContext` e lança
  `redirect('/entrar?retorno=...')` no 401. `exigirPerfil([...])` lê o contexto e
  redireciona quem não tem o perfil. Motivo: um lugar só, roda antes de qualquer loader e
  em toda navegação.

  ```ts
  export const exigirPerfil =
    (permitidos: readonly Perfil[]): MiddlewareFunction =>
    ({ context }) => {
      const sessao = context.get(contextoSessao);
      if (!sessao || !permitidos.includes(sessao.perfil)) throw redirect('/');
    };
  ```

- Use os perfis da **matriz de permissões do PRD** e os valores do enum gerado pelo Orval.
  A matriz ainda tem `[NECESSITA CLARIFICAÇÃO]`: na dúvida, pergunte.
- No `loader`, só **aqueça o cache** do TanStack Query e devolva `null`; a tela lê com o
  hook gerado. Dado crítico: `await clienteQuery.query({ ...opcoes, staleTime: 'static' })`.
  Dado secundário: `void clienteQuery.query(opcoes).catch(noop)`.

  ```ts
  export async function carregarPedidos() {
    void clienteQuery.query(getListarPedidosQueryOptions()).catch(noop);
    return null;
  }
  ```

- Dê `ErrorBoundary` à raiz (e a telas que precisem de erro próprio) com `useRouteError`
  e `isRouteErrorResponse`; mostre a mensagem amigável e o código de rastreio do
  `ErroApi` (skill `formularios-erros`).
- Guarde filtros e paginação na URL com `useSearchParams`.
- No logout, chame `clienteQuery.clear()` antes de navegar para `/entrar`.
- Teste componente com rota usando `createRoutesStub`; teste middleware com
  `createMemoryRouter` + `RouterProvider`. Rotas de login, compra, recarga e recebimento
  também exigem `pnpm test:e2e`.

## Anti-padrões (não faça)

- `useLoaderData` como fonte de dados de servidor, ou `fetch` dentro de `loader`/
  `middleware` — duplica cache e foge do cliente gerado.

  ```ts
  // errado
  export async function loader() {
    return (await fetch('/api/pedidos')).json();
  }
  ```

- Componente guarda espalhado (`<SoAdmin>` em cada tela) em vez de middleware na rota.
- Tratar o redirect do app como segurança: a API é quem autoriza (403). Não esconda dado
  sensível só pela rota.
- Inventar caminho da API ou nome de operação: vêm do Orval (constituição, seção 3).
- Mostrar `error.message` ou `stack` cru no `ErrorBoundary`.
- Instalar `react-router-dom` ou copiar exemplo de v6/v7 com `future.v8_*`.

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/react-router.md` (parte A)
- PRD: `../wabazsms-docs/prd.md` (Matriz de permissões, ADR-009, ADR-010, ADR-017)
- Skills relacionadas: `.agents/skills/tecnologias/tanstack-query/`,
  `.agents/skills/tecnologias/orval/`, `.agents/skills/seguranca/`,
  `.agents/skills/arquitetura/`, `.agents/skills/tecnologias/playwright/`
