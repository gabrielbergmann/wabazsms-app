import { describe, expect, it } from 'vitest';
import {
  ehStatusPedido,
  juntarStatus,
  separarStatus,
  STATUS_FINALIZADOS,
  STATUS_PEDIDO,
  statusPedido,
} from './status-pedido';

describe('status do pedido', () => {
  it('tem rótulo para cada status e pulsa só nos em andamento', () => {
    expect(STATUS_PEDIDO).toHaveLength(6);
    expect(statusPedido.AGUARDANDO_CODIGO).toEqual({
      rotulo: 'Aguardando código',
      tom: 'alerta',
      pulsar: true,
    });
    expect(statusPedido.CODIGO_RECEBIDO.tom).toBe('sucesso');
  });

  it('junta e separa o filtro de status da API', () => {
    expect(juntarStatus(STATUS_FINALIZADOS)).toBe('CODIGO_RECEBIDO,CONCLUIDO,EXPIRADO,CANCELADO');
    expect(separarStatus('AGUARDANDO_CODIGO,xpto,EXPIRADO')).toEqual([
      'AGUARDANDO_CODIGO',
      'EXPIRADO',
    ]);
    expect(separarStatus('')).toEqual([]);
    expect(ehStatusPedido('CRIADO')).toBe(true);
    expect(ehStatusPedido('criado')).toBe(false);
  });
});
