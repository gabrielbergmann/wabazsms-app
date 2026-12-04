import type { RouteObject } from 'react-router';
import { carregarPaginaEmConstrucao } from '@/compartilhado/ui/carregar-pagina-em-construcao';

export const rotasIntegracoesMeta: RouteObject[] = [
  {
    path: 'integracoes/contas-meta',
    handle: { titulo: 'Contas Meta', permissao: 'integracoes' },
    lazy: carregarPaginaEmConstrucao,
  },
  {
    path: 'integracoes/bms',
    handle: { titulo: 'Gestão de BMs', permissao: 'integracoes' },
    lazy: carregarPaginaEmConstrucao,
  },
];
