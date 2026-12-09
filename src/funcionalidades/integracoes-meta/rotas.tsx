import type { RouteObject } from 'react-router';

/** Telas da Meta (spec 006): Admin e Operador (`integracoes`, ADR-001). */
export const rotasIntegracoesMeta: RouteObject[] = [
  {
    path: 'integracoes/contas-meta',
    handle: { titulo: 'Contas Meta', permissao: 'integracoes' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-contas-meta')).PaginaContasMeta,
    }),
  },
  {
    path: 'integracoes/bms',
    handle: { titulo: 'Gestão de BMs', permissao: 'integracoes' },
    lazy: async () => ({ Component: (await import('./paginas/pagina-bms')).PaginaBms }),
  },
  {
    path: 'integracoes/bms/:idBm',
    handle: { titulo: 'Conta Meta', permissao: 'integracoes' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-detalhe-bm')).PaginaDetalheBm,
    }),
  },
];
