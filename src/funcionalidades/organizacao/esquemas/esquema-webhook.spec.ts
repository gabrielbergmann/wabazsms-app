import { describe, expect, it } from 'vitest';
import type { Webhook } from '@/compartilhado/api/gerado/modelos';
import {
  corpoEdicaoWebhook,
  corpoNovoWebhook,
  esquemaWebhook,
  valoresDoWebhook,
} from './esquema-webhook';

const WEBHOOK: Webhook = {
  id: 'w-1',
  url: 'https://exemplo.com.br/ganchos',
  descricao: 'Sistema WABAZ',
  eventos: ['pedido.codigo_recebido', 'pedido.cancelado'],
  ativo: true,
  falhasSeguidas: 0,
  desativadoMotivo: null,
  desativadoEm: null,
  criadoEm: '2026-12-01T12:00:00.000Z',
  atualizadoEm: '2026-12-01T12:00:00.000Z',
};

describe('esquema do webhook (RF28, RF32)', () => {
  it('exige URL, ao menos um evento e descrição de até 120', () => {
    expect(esquemaWebhook.safeParse({ url: ' ', descricao: '', eventos: [] }).success).toBe(false);
    expect(
      esquemaWebhook.safeParse({
        url: 'https://x.com',
        descricao: 'a'.repeat(121),
        eventos: ['pedido.cancelado'],
      }).success,
    ).toBe(false);
    expect(
      esquemaWebhook.safeParse({
        url: 'https://x.com',
        descricao: '',
        eventos: ['pedido.cancelado'],
      }).success,
    ).toBe(true);
  });

  it('cadastro sem descrição quando ela fica vazia', () => {
    expect(
      corpoNovoWebhook({ url: 'https://x.com', descricao: '  ', eventos: ['pedido.cancelado'] }),
    ).toEqual({ url: 'https://x.com', eventos: ['pedido.cancelado'] });
    expect(
      corpoNovoWebhook({ url: 'https://x.com', descricao: 'Meu', eventos: ['pedido.cancelado'] }),
    ).toEqual({ url: 'https://x.com', descricao: 'Meu', eventos: ['pedido.cancelado'] });
  });

  it('edição leva só o que mudou; descrição apagada vai como null', () => {
    const valores = valoresDoWebhook(WEBHOOK);
    expect(corpoEdicaoWebhook(WEBHOOK, valores)).toEqual({});
    expect(corpoEdicaoWebhook(WEBHOOK, { ...valores, descricao: '' })).toEqual({ descricao: null });
    expect(
      corpoEdicaoWebhook(WEBHOOK, {
        ...valores,
        eventos: ['pedido.cancelado', 'pedido.codigo_recebido'],
      }),
    ).toEqual({});
    expect(
      corpoEdicaoWebhook(WEBHOOK, {
        ...valores,
        url: 'https://novo.com',
        eventos: ['carteira.recarga_confirmada'],
      }),
    ).toEqual({ url: 'https://novo.com', eventos: ['carteira.recarga_confirmada'] });
    expect(valoresDoWebhook({ ...WEBHOOK, descricao: null }).descricao).toBe('');
  });
});
