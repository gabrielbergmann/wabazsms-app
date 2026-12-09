import { describe, expect, it } from 'vitest';
import {
  esquemaFiltrosApi,
  esquemaFiltrosEntregas,
  parametrosEntregas,
  temFiltroEntregas,
} from './filtros-integracoes';

describe('filtros de /organizacao/api', () => {
  it('aba inválida vira "chaves"', () => {
    expect(esquemaFiltrosApi.parse({ aba: 'x' }).aba).toBe('chaves');
    expect(esquemaFiltrosApi.parse({ aba: 'webhooks' }).aba).toBe('webhooks');
  });

  it('(RF36) filtros das entregas viram parâmetros só quando preenchidos', () => {
    const vazios = esquemaFiltrosEntregas.parse({ status: 'X', tipoEvento: 'y', pagina: '0' });
    expect(vazios).toEqual({ status: '', tipoEvento: '', pagina: 1 });
    expect(temFiltroEntregas(vazios)).toBe(false);
    expect(parametrosEntregas(vazios)).toEqual({ pagina: 1, tamanho: 20 });
    const cheios = esquemaFiltrosEntregas.parse({
      status: 'FALHOU',
      tipoEvento: 'webhook.teste',
      pagina: '2',
    });
    expect(temFiltroEntregas(cheios)).toBe(true);
    expect(parametrosEntregas(cheios)).toEqual({
      pagina: 2,
      tamanho: 20,
      status: 'FALHOU',
      tipoEvento: 'webhook.teste',
    });
  });
});
