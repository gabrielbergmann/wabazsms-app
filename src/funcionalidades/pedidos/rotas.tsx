import type { RouteObject } from 'react-router';

export const rotasPedidos: RouteObject[] = [
  {
    path: 'pedidos/novo',
    handle: { titulo: 'Comprar número', permissao: 'comprarNumero' },
    lazy: async () => {
      const [{ PaginaComprarNumero }, { SecaoAtivacaoWaba }] = await Promise.all([
        import('./paginas/pagina-comprar-numero'),
        import('./componentes/ativacao-waba/secao-ativacao-waba'),
      ]);
      // Compra com a seção "Ativar numa WABA" da spec 006 (ADR-014 da 003).
      function PaginaComprarNumeroComWaba() {
        return <PaginaComprarNumero SecaoAtivacaoWaba={SecaoAtivacaoWaba} />;
      }
      return { Component: PaginaComprarNumeroComWaba };
    },
  },
  {
    path: 'pedidos',
    handle: { titulo: 'Meus pedidos', permissao: 'verPedidos' },
    lazy: async () => ({ Component: (await import('./paginas/pagina-pedidos')).PaginaPedidos }),
  },
  {
    path: 'pedidos/:idPedido',
    handle: { titulo: 'Detalhe do pedido', permissao: 'verPedidos' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-detalhe-pedido')).PaginaDetalhePedido,
    }),
  },
];
