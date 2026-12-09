import type { RouteObject } from 'react-router';

export const rotasOrganizacao: RouteObject[] = [
  {
    path: 'organizacao/equipe',
    handle: { titulo: 'Equipe', permissao: 'organizacao', segundoFator: 'organizacao' },
    lazy: async () => ({ Component: (await import('./paginas/pagina-equipe')).PaginaEquipe }),
  },
  {
    path: 'organizacao/api',
    handle: { titulo: 'API e webhooks', permissao: 'organizacao', segundoFator: 'organizacao' },
    lazy: async () => ({ Component: (await import('./paginas/pagina-api')).PaginaApi }),
  },
  {
    path: 'organizacao/api/webhooks/:idWebhook',
    handle: { titulo: 'Webhook', permissao: 'organizacao', segundoFator: 'organizacao' },
    lazy: async () => ({ Component: (await import('./paginas/pagina-webhook')).PaginaWebhook }),
  },
  {
    path: 'organizacao/configuracoes',
    handle: { titulo: 'Configurações', permissao: 'organizacao', segundoFator: 'organizacao' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-configuracoes')).PaginaConfiguracoes,
    }),
  },
];
