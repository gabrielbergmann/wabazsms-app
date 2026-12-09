import type { RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';
import { rotasLandings } from './rotas';

describe('rotasLandings', () => {
  it('registra as quatro páginas das landings, só para quem vê as landings', () => {
    expect(
      rotasLandings.map((rota) => [rota.path, (rota.handle as { titulo: string }).titulo]),
    ).toEqual([
      ['landings', 'Landing pages'],
      ['landings/nova', 'Nova landing page'],
      ['landings/:idLanding', 'Landing page'],
      ['landings/:idLanding/editar', 'Editar landing page'],
    ]);
    for (const rota of rotasLandings) {
      expect(rota.handle).toMatchObject({ permissao: 'landings' });
    }
  });

  it('carrega cada página sob demanda (RNF05)', async () => {
    const nomes: string[] = [];
    for (const rota of rotasLandings) {
      const carregar = rota.lazy as () => Promise<Pick<RouteObject, 'Component'>>;
      const { Component } = await carregar();
      nomes.push(Component?.name ?? '');
    }
    expect(nomes).toEqual([
      'PaginaLandings',
      'PaginaNovaLanding',
      'PaginaLanding',
      'PaginaEditarLanding',
    ]);
  });
});
