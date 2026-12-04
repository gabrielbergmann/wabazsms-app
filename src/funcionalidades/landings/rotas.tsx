import type { RouteObject } from 'react-router';
import { carregarPaginaEmConstrucao } from '@/compartilhado/ui/carregar-pagina-em-construcao';

export const rotasLandings: RouteObject[] = [
  {
    path: 'landings',
    handle: { titulo: 'Landing pages', permissao: 'landings' },
    lazy: carregarPaginaEmConstrucao,
  },
  {
    path: 'landings/nova',
    handle: { titulo: 'Nova landing', permissao: 'landings' },
    lazy: carregarPaginaEmConstrucao,
  },
];
