import type { RouteObject } from 'react-router';

export const rotasVisaoGeral: RouteObject[] = [
  {
    index: true,
    handle: { titulo: 'Visão geral' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-visao-geral')).PaginaVisaoGeral,
    }),
  },
];
