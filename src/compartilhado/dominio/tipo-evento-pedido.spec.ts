import { describe, expect, it } from 'vitest';
import { PedidoDetalheLinhaDoTempoItemTipo } from '@/compartilhado/api/gerado/modelos';
import { eventoDeFalha, tipoEventoPedido } from './tipo-evento-pedido';
import { NIVEIS, nivel } from './nivel';

describe('rótulos da linha do tempo', () => {
  it('todo tipo do contrato tem rótulo em português', () => {
    for (const tipo of Object.values(PedidoDetalheLinhaDoTempoItemTipo)) {
      expect(tipoEventoPedido[tipo]).toMatch(/\S/);
    }
    expect(tipoEventoPedido.NOVO_SMS_SOLICITADO).toBe('Novo SMS solicitado');
  });

  it('cancelado e expirado aparecem como falha', () => {
    expect(eventoDeFalha('CANCELADO')).toBe(true);
    expect(eventoDeFalha('EXPIRADO')).toBe(true);
    expect(eventoDeFalha('CODIGO_RECEBIDO')).toBe(false);
  });
});

describe('níveis', () => {
  it('tem rótulo e descrição sem nome de provedor', () => {
    expect(NIVEIS.map((item) => nivel[item].rotulo)).toEqual(['Bronze', 'Silver', 'Gold']);
    expect(nivel.SILVER.descricao).toBe('Troca de provedor se o código não chegar.');
  });
});
