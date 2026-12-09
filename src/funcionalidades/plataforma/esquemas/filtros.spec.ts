import { describe, expect, it } from 'vitest';
import {
  esquemaFiltrosAuditoria,
  esquemaFiltrosLandings,
  esquemaFiltrosOrganizacao,
  esquemaFiltrosPainel,
  esquemaFiltrosPedidos,
  parametrosAuditoria,
  parametrosDoPainel,
  parametrosExtrato,
  parametrosLandings,
  parametrosPedidos,
  periodoDoPainel,
} from './filtros';

describe('filtros da plataforma', () => {
  it('painel: padrão dos últimos 30 dias e faixa [de, ate) em São Paulo (RF06)', () => {
    const vazio = esquemaFiltrosPainel.parse({});
    expect(periodoDoPainel(vazio, '2026-12-08')).toEqual({ de: '2026-11-09', ate: '2026-12-08' });
    expect(periodoDoPainel({ de: '', ate: '2026-12-01' }, '2026-12-08')).toEqual({
      de: '2026-11-02',
      ate: '2026-12-01',
    });
    expect(parametrosDoPainel({ de: '2026-12-01', ate: '2026-12-07' })).toEqual({
      de: '2026-12-01T03:00:00.000Z',
      ate: '2026-12-08T03:00:00.000Z',
    });
  });

  it('valores inválidos na URL viram o padrão', () => {
    expect(esquemaFiltrosPainel.parse({ de: '01/12/2026', ate: 'x' })).toEqual({ de: '', ate: '' });
    expect(esquemaFiltrosPedidos.parse({ status: 'NOPE', nivel: 'PLATINA', pagina: '-1' })).toEqual(
      {
        organizacaoId: '',
        status: '',
        nivel: '',
        de: '',
        ate: '',
        pagina: 1,
      },
    );
    expect(esquemaFiltrosOrganizacao.parse({ aba: 'outra' }).aba).toBe('dados');
  });

  it('só os filtros preenchidos vão para a query, com tamanho 20 (RNF01)', () => {
    expect(
      parametrosPedidos(esquemaFiltrosPedidos.parse({ status: 'CONCLUIDO', pagina: '3' })),
    ).toEqual({ pagina: 3, tamanho: 20, status: 'CONCLUIDO' });
    expect(parametrosExtrato(esquemaFiltrosOrganizacao.parse({ tipo: 'AJUSTE' }))).toEqual({
      pagina: 1,
      tamanho: 20,
      tipo: 'AJUSTE',
    });
    expect(parametrosLandings(esquemaFiltrosLandings.parse({ slug: ' promo ' }))).toEqual({
      pagina: 1,
      tamanho: 20,
      slug: 'promo',
    });
    expect(
      parametrosAuditoria(esquemaFiltrosAuditoria.parse({ acao: 'carteira.ajuste_manual' })),
    ).toEqual({ pagina: 1, tamanho: 20, acao: 'carteira.ajuste_manual' });
  });
});
