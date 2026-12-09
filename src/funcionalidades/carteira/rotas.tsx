import type { RouteObject } from 'react-router';

/** Páginas da carteira (spec 004), cada uma num pedaço próprio do build (RNF03). */
export const rotasCarteira: RouteObject[] = [
  {
    path: 'carteira',
    handle: { titulo: 'Carteira', permissao: 'carteira' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-carteira')).PaginaCarteira,
    }),
  },
  {
    path: 'carteira/recarga',
    handle: { titulo: 'Adicionar saldo', permissao: 'carteira' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-recarga')).PaginaRecarga,
    }),
  },
  {
    path: 'carteira/recargas',
    handle: { titulo: 'Recargas', permissao: 'carteira' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-recargas')).PaginaRecargas,
    }),
  },
  {
    path: 'carteira/recargas/:idRecarga',
    handle: { titulo: 'Detalhe da recarga', permissao: 'carteira' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-detalhe-recarga')).PaginaDetalheRecarga,
    }),
  },
  {
    path: 'carteira/extrato',
    handle: { titulo: 'Extrato', permissao: 'carteira' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-extrato')).PaginaExtrato,
    }),
  },
];
