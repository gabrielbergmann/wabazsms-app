import { describe, expect, it } from 'vitest';
import { esquemaFiltrosPedidos, parametrosDaLista, temFiltro } from './filtros-pedidos';

describe('filtros de pedidos', () => {
  it('valores inválidos da URL viram o padrão', () => {
    expect(
      esquemaFiltrosPedidos.parse({ nivel: 'OURO', de: '03/12/2026', usuario: 'x', pagina: '0' }),
    ).toEqual({ status: '', nivel: '', de: '', ate: '', usuario: '', pagina: 1 });
  });

  it('monta os parâmetros da API só com o que foi escolhido', () => {
    const filtros = esquemaFiltrosPedidos.parse({
      status: 'AGUARDANDO_CODIGO,xpto,EXPIRADO',
      nivel: 'GOLD',
      de: '2026-12-01',
      ate: '2026-12-03',
      usuario: '0193a1b2-0000-7000-8000-0000000000aa',
      pagina: '2',
    });
    expect(temFiltro(filtros)).toBe(true);
    expect(parametrosDaLista(filtros)).toEqual({
      pagina: 2,
      tamanho: 20,
      status: 'AGUARDANDO_CODIGO,EXPIRADO',
      nivel: 'GOLD',
      de: '2026-12-01',
      ate: '2026-12-03',
      usuarioId: '0193a1b2-0000-7000-8000-0000000000aa',
    });
    expect(parametrosDaLista(esquemaFiltrosPedidos.parse({}))).toEqual({ pagina: 1, tamanho: 20 });
    expect(temFiltro(esquemaFiltrosPedidos.parse({}))).toBe(false);
  });
});
