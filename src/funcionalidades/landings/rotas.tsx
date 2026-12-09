import type { RouteObject } from 'react-router';

/** Páginas das landings (spec 007), cada uma num pedaço próprio do build (RNF05). */
export const rotasLandings: RouteObject[] = [
  {
    path: 'landings',
    handle: { titulo: 'Landing pages', permissao: 'landings' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-landings')).PaginaLandings,
    }),
  },
  {
    path: 'landings/nova',
    handle: { titulo: 'Nova landing page', permissao: 'landings' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-nova-landing')).PaginaNovaLanding,
    }),
  },
  {
    path: 'landings/:idLanding',
    handle: { titulo: 'Landing page', permissao: 'landings' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-landing')).PaginaLanding,
    }),
  },
  {
    path: 'landings/:idLanding/editar',
    handle: { titulo: 'Editar landing page', permissao: 'landings' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-editar-landing')).PaginaEditarLanding,
    }),
  },
];
