import { replace, type RouteObject } from 'react-router';

/** Todas as rotas da área exigem o perfil de plataforma e a 2FA (RF01, RF02). */
function dadosRota(titulo: string) {
  return { titulo, permissao: 'plataforma', segundoFator: 'plataforma' } as const;
}

/**
 * Painel da Cronn (spec 008): uma página por rota, cada uma num pedaço próprio do build
 * (RNF01). `/admin/*` são os caminhos das notificações (ADR-005), redirecionados com as
 * mesmas guardas.
 */
export const rotasPlataforma: RouteObject[] = [
  {
    path: 'plataforma',
    handle: dadosRota('Painel da plataforma'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-painel')).PaginaPainel,
    }),
  },
  {
    path: 'plataforma/provedores',
    handle: dadosRota('Provedores'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-provedores')).PaginaProvedores,
    }),
  },
  {
    path: 'plataforma/precos',
    handle: dadosRota('Preços e cotação'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-precos')).PaginaPrecos,
    }),
  },
  {
    path: 'plataforma/organizacoes',
    handle: dadosRota('Organizações'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-organizacoes')).PaginaOrganizacoes,
    }),
  },
  {
    path: 'plataforma/organizacoes/:idOrganizacao',
    handle: dadosRota('Organização'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-organizacao')).PaginaOrganizacao,
    }),
  },
  {
    path: 'plataforma/usuarios',
    handle: dadosRota('Usuários'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-usuarios')).PaginaUsuarios,
    }),
  },
  {
    path: 'plataforma/usuarios/:idUsuario',
    handle: dadosRota('Usuário'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-usuario')).PaginaUsuario,
    }),
  },
  {
    path: 'plataforma/pedidos',
    handle: dadosRota('Pedidos'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-pedidos')).PaginaPedidos,
    }),
  },
  {
    path: 'plataforma/pedidos/:idPedido',
    handle: dadosRota('Pedido'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-pedido')).PaginaPedido,
    }),
  },
  {
    path: 'plataforma/recargas',
    handle: dadosRota('Recargas'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-recargas')).PaginaRecargas,
    }),
  },
  {
    path: 'plataforma/landings',
    handle: dadosRota('Landings'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-landings')).PaginaLandings,
    }),
  },
  {
    path: 'plataforma/landings/:idLanding',
    handle: dadosRota('Landing'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-landing')).PaginaLanding,
    }),
  },
  {
    path: 'plataforma/auditoria',
    handle: dadosRota('Auditoria'),
    lazy: async () => ({
      Component: (await import('./paginas/pagina-auditoria')).PaginaAuditoria,
    }),
  },
  // Caminhos das notificações (RF05, ADR-005 e ADR-006).
  {
    path: 'admin/provedores',
    handle: dadosRota('Provedores'),
    loader: () => replace('/plataforma/provedores'),
  },
  {
    path: 'admin/recargas/:idRecarga',
    handle: dadosRota('Recargas'),
    loader: ({ params }) => {
      const busca = new URLSearchParams({ status: 'EM_ANALISE', destaque: params.idRecarga ?? '' });
      return replace(`/plataforma/recargas?${busca.toString()}`);
    },
  },
];
