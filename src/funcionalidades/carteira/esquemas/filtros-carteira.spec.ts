import { describe, expect, it } from 'vitest';
import {
  esquemaFiltrosExtrato,
  esquemaFiltrosRecargas,
  parametrosDasRecargas,
  parametrosDoCsv,
  parametrosDoExtrato,
  temFiltroExtrato,
} from './filtros-carteira';

describe('filtros do extrato', () => {
  it('valores inválidos da URL viram o padrão e os tipos ficam na ordem do enum', () => {
    expect(
      esquemaFiltrosExtrato.parse({ tipo: 'AJUSTE,x,CREDITO', de: '03/12/2026', pagina: '0' }),
    ).toEqual({ tipo: 'CREDITO,AJUSTE', de: '', ate: '', pagina: 1 });
    expect(esquemaFiltrosExtrato.parse({ tipo: ['a', 'b'] })).toEqual({
      tipo: '',
      de: '',
      ate: '',
      pagina: 1,
    });
  });

  it('monta os parâmetros do extrato e do CSV só com o que foi escolhido', () => {
    const filtros = esquemaFiltrosExtrato.parse({
      tipo: 'CREDITO,AJUSTE',
      de: '2026-11-01',
      ate: '2026-11-30',
      pagina: '2',
    });
    expect(temFiltroExtrato(filtros)).toBe(true);
    expect(parametrosDoExtrato(filtros)).toEqual({
      pagina: 2,
      tamanho: 20,
      tipo: 'CREDITO,AJUSTE',
      de: '2026-11-01',
      ate: '2026-11-30',
    });
    expect(parametrosDoCsv(filtros)).toEqual({
      tipo: 'CREDITO,AJUSTE',
      de: '2026-11-01',
      ate: '2026-11-30',
    });
    const vazio = esquemaFiltrosExtrato.parse({});
    expect(temFiltroExtrato(vazio)).toBe(false);
    expect(parametrosDoExtrato(vazio)).toEqual({ pagina: 1, tamanho: 20 });
    expect(parametrosDoCsv(vazio)).toEqual({});
  });
});

describe('filtros das recargas', () => {
  it('aceita um status do enum e monta os parâmetros', () => {
    expect(esquemaFiltrosRecargas.parse({ status: 'pendente' })).toEqual({ status: '', pagina: 1 });
    const filtros = esquemaFiltrosRecargas.parse({ status: 'PENDENTE', pagina: '3' });
    expect(parametrosDasRecargas(filtros)).toEqual({ pagina: 3, tamanho: 20, status: 'PENDENTE' });
    expect(parametrosDasRecargas(esquemaFiltrosRecargas.parse({}))).toEqual({
      pagina: 1,
      tamanho: 20,
    });
  });
});
