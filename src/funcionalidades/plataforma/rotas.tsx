import type { RouteObject } from 'react-router';
import { carregarPaginaEmConstrucao } from '@/compartilhado/ui/carregar-pagina-em-construcao';

export const rotasPlataforma: RouteObject[] = [
  {
    path: 'plataforma',
    handle: { titulo: 'Painel da plataforma', permissao: 'plataforma', segundoFator: 'plataforma' },
    lazy: carregarPaginaEmConstrucao,
  },
  ...(
    [
      ['organizacoes', 'Organizações'],
      ['pedidos', 'Pedidos'],
      ['provedores', 'Provedores'],
      ['precos', 'Preços'],
      ['ajustes', 'Ajustes e estornos'],
    ] as const
  ).map(([caminho, titulo]): RouteObject => ({
    path: `plataforma/${caminho}`,
    handle: { titulo, permissao: 'plataforma', segundoFator: 'plataforma' },
    lazy: carregarPaginaEmConstrucao,
  })),
];
