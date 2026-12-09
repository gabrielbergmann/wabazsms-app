import { describe, expect, it } from 'vitest';
import {
  ehTipoLancamento,
  juntarTipos,
  separarTipos,
  TIPOS_LANCAMENTO,
  tipoLancamento,
} from './tipo-lancamento';

describe('tipo de lançamento', () => {
  it('tem rótulo em português para cada tipo', () => {
    expect(TIPOS_LANCAMENTO.map((tipo) => tipoLancamento[tipo].rotulo)).toEqual([
      'Recarga',
      'Reserva',
      'Cobrança',
      'Liberação',
      'Estorno',
      'Ajuste',
    ]);
    expect(ehTipoLancamento('CREDITO')).toBe(true);
    expect(ehTipoLancamento('credito')).toBe(false);
  });

  it('junta e separa o filtro da API na ordem do enum, sem repetir', () => {
    expect(separarTipos('AJUSTE,xpto,CREDITO,AJUSTE')).toEqual(['CREDITO', 'AJUSTE']);
    expect(separarTipos('')).toEqual([]);
    expect(juntarTipos(['AJUSTE', 'CREDITO'])).toBe('CREDITO,AJUSTE');
    expect(juntarTipos([])).toBe('');
  });
});
