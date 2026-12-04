import type { RouteObject } from 'react-router';

/** Minha conta: abas Dados, Segurança e Sessões (spec 002, RF29). */
export const rotasConta: RouteObject[] = [
  {
    path: 'conta',
    handle: { titulo: 'Minha conta', permissao: 'conta' },
    lazy: async () => ({ Component: (await import('./componentes/layout-conta')).LayoutConta }),
    children: [
      {
        index: true,
        handle: { titulo: 'Minha conta' },
        lazy: async () => ({ Component: (await import('./paginas/pagina-dados')).PaginaDados }),
      },
      {
        path: 'seguranca',
        handle: { titulo: 'Segurança' },
        lazy: async () => ({
          Component: (await import('./paginas/pagina-seguranca')).PaginaSeguranca,
        }),
      },
      {
        path: 'sessoes',
        handle: { titulo: 'Sessões' },
        lazy: async () => ({ Component: (await import('./paginas/pagina-sessoes')).PaginaSessoes }),
      },
    ],
  },
];
