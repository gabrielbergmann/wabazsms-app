import type { RouteObject } from 'react-router';

/** Página de notificações (spec 003, ADR-007): todos com sessão; aberta pelo sino. */
export const rotasNotificacoes: RouteObject[] = [
  {
    path: 'notificacoes',
    handle: { titulo: 'Notificações' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-notificacoes')).PaginaNotificacoes,
    }),
  },
];
