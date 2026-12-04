import type { RouteObject } from 'react-router';
import { carregarPaginaEmConstrucao } from '@/compartilhado/ui/carregar-pagina-em-construcao';

export const rotasPedidos: RouteObject[] = [
  {
    path: 'pedidos/novo',
    handle: { titulo: 'Comprar número', permissao: 'comprarNumero' },
    lazy: carregarPaginaEmConstrucao,
  },
  {
    path: 'pedidos',
    handle: { titulo: 'Meus pedidos', permissao: 'verPedidos' },
    lazy: carregarPaginaEmConstrucao,
  },
  {
    path: 'pedidos/:idPedido',
    handle: { titulo: 'Detalhe do pedido', permissao: 'verPedidos' },
    lazy: carregarPaginaEmConstrucao,
  },
];
