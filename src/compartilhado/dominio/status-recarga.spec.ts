import { describe, expect, it } from 'vitest';
import { ehStatusRecarga, STATUS_RECARGA, statusRecarga } from './status-recarga';

describe('status da recarga', () => {
  it('tem rótulo para cada status e pulsa só enquanto aguarda o pagamento', () => {
    expect(STATUS_RECARGA).toEqual(['PENDENTE', 'CONFIRMADA', 'EXPIRADA', 'FALHOU', 'EM_ANALISE']);
    expect(statusRecarga.PENDENTE).toEqual({
      rotulo: 'Aguardando pagamento',
      tom: 'alerta',
      pulsar: true,
    });
    expect(statusRecarga.CONFIRMADA).toEqual({ rotulo: 'Confirmada', tom: 'sucesso' });
    expect(statusRecarga.EXPIRADA.tom).toBe('neutro');
    expect(statusRecarga.FALHOU.tom).toBe('erro');
    expect(statusRecarga.EM_ANALISE).toEqual({ rotulo: 'Em análise', tom: 'info' });
  });

  it('reconhece só os valores do enum', () => {
    expect(ehStatusRecarga('PENDENTE')).toBe(true);
    expect(ehStatusRecarga('pendente')).toBe(false);
  });
});
