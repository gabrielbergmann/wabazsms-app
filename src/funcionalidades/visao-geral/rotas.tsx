import type { RouteObject } from 'react-router';
import { carregarPaginaEmConstrucao } from '@/compartilhado/ui/carregar-pagina-em-construcao';

export const rotasVisaoGeral: RouteObject[] = [
  { index: true, handle: { titulo: 'Visão geral' }, lazy: carregarPaginaEmConstrucao },
];
