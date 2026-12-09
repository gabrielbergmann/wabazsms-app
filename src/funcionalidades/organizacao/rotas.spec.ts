import type { RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';
import { rotasOrganizacao } from './rotas';

describe('rotasOrganizacao', () => {
  it('registra as quatro páginas da organização atrás da guarda de 2FA (RF40)', () => {
    expect(rotasOrganizacao.map((rota) => rota.path)).toEqual([
      'organizacao/equipe',
      'organizacao/api',
      'organizacao/api/webhooks/:idWebhook',
      'organizacao/configuracoes',
    ]);
    for (const rota of rotasOrganizacao) {
      expect(rota.handle).toMatchObject({ permissao: 'organizacao', segundoFator: 'organizacao' });
    }
  });

  it('carrega cada página sob demanda (RNF04)', async () => {
    const nomes: string[] = [];
    for (const rota of rotasOrganizacao) {
      const carregar = rota.lazy as () => Promise<Pick<RouteObject, 'Component'>>;
      const { Component } = await carregar();
      nomes.push(Component?.name ?? '');
    }
    expect(nomes).toEqual(['PaginaEquipe', 'PaginaApi', 'PaginaWebhook', 'PaginaConfiguracoes']);
  });
});
