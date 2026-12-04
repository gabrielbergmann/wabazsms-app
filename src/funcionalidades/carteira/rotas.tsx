import type { RouteObject } from 'react-router';
import { carregarPaginaEmConstrucao } from '@/compartilhado/ui/carregar-pagina-em-construcao';

export const rotasCarteira: RouteObject[] = [
  {
    path: 'carteira',
    handle: { titulo: 'Carteira', permissao: 'carteira' },
    lazy: carregarPaginaEmConstrucao,
  },
  {
    path: 'carteira/recarga',
    handle: { titulo: 'Adicionar saldo', permissao: 'carteira' },
    lazy: carregarPaginaEmConstrucao,
  },
  {
    path: 'carteira/extrato',
    handle: { titulo: 'Extrato', permissao: 'carteira' },
    lazy: carregarPaginaEmConstrucao,
  },
];
