import type { RouteObject } from 'react-router';

/**
 * Autorização da extensão de navegador (spec 010). Fica na moldura de acesso, fora do menu: a
 * extensão a abre numa janela pequena. `verPedidos` são os perfis com `pedidos:ler` na API.
 */
export const rotasExtensao: RouteObject[] = [
  {
    path: 'extensao/conectar',
    handle: { titulo: 'Conectar a extensão', permissao: 'verPedidos' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-conectar-extensao')).PaginaConectarExtensao,
    }),
  },
];
