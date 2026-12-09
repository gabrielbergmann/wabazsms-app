import { describe, expect, it } from 'vitest';
import { calcularTaxa, parametrosTaxaSucesso } from './use-taxa-sucesso';

describe('taxa de sucesso', () => {
  it('arredonda para porcentagem inteira e devolve null sem finalizados', () => {
    expect(calcularTaxa(9, 12)).toBe(75);
    expect(calcularTaxa(2, 3)).toBe(67);
    expect(calcularTaxa(0, 0)).toBeNull();
  });

  it('usa o dia de São Paulo: 01:00 UTC ainda é o dia anterior', () => {
    const { comCodigo, finalizados } = parametrosTaxaSucesso(new Date('2026-12-04T01:00:00.000Z'));
    expect(comCodigo).toEqual({
      de: '2026-11-04',
      ate: '2026-12-03',
      tamanho: 1,
      status: 'CODIGO_RECEBIDO,CONCLUIDO',
    });
    expect(finalizados.status).toBe('CODIGO_RECEBIDO,CONCLUIDO,EXPIRADO,CANCELADO');
  });
});
