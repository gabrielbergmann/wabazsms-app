import type { RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';
import { rotasCarteira } from './rotas';

describe('rotasCarteira', () => {
  it('registra as cinco páginas da carteira, só para quem vê a carteira', () => {
    expect(rotasCarteira.map((rota) => rota.path)).toEqual([
      'carteira',
      'carteira/recarga',
      'carteira/recargas',
      'carteira/recargas/:idRecarga',
      'carteira/extrato',
    ]);
    for (const rota of rotasCarteira) {
      expect(rota.handle).toMatchObject({ permissao: 'carteira' });
    }
  });

  it('carrega cada página sob demanda (RNF03)', async () => {
    const nomes: string[] = [];
    for (const rota of rotasCarteira) {
      expect(typeof rota.lazy).toBe('function');
      const carregar = rota.lazy as () => Promise<Pick<RouteObject, 'Component'>>;
      const { Component } = await carregar();
      nomes.push(Component?.name ?? '');
    }
    expect(nomes).toEqual([
      'PaginaCarteira',
      'PaginaRecarga',
      'PaginaRecargas',
      'PaginaDetalheRecarga',
      'PaginaExtrato',
    ]);
  });
});
