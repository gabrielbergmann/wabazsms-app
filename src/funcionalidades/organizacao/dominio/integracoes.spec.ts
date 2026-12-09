import { describe, expect, it } from 'vitest';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  configSituacaoWebhook,
  ESCOPOS_CHAVE_API,
  EVENTOS_WEBHOOK,
  eventoWebhook,
  formatarCorpoEntrega,
  recursoSumiu,
  textoFalhasSeguidas,
  webhookNaoEncontrado,
} from './integracoes';

function erro(status: number, codigo: string) {
  return new ErroApi({ status, codigo, detail: 'detalhe' });
}

describe('domínio das integrações', () => {
  it('oferece os três escopos e os cinco eventos assináveis, com rótulo', () => {
    expect(ESCOPOS_CHAVE_API).toEqual(['NUMEROS_COMPRAR', 'PEDIDOS_LER', 'CARTEIRA_LER']);
    expect(EVENTOS_WEBHOOK).toHaveLength(5);
    expect(EVENTOS_WEBHOOK).not.toContain('webhook.teste');
    expect(eventoWebhook['webhook.teste']).toBe('Teste');
  });

  it('situação do webhook pelo campo ativo', () => {
    expect(configSituacaoWebhook(true).rotulo).toBe('Ativo');
    expect(configSituacaoWebhook(false).rotulo).toBe('Inativo');
  });

  it('(RF30) texto das falhas seguidas no singular e no plural', () => {
    expect(textoFalhasSeguidas(1)).toBe('1 entrega seguida falhou.');
    expect(textoFalhasSeguidas(10)).toBe('10 entregas seguidas falharam.');
  });

  it('(ADR-007) corpo JSON sai indentado; o que não é JSON sai como veio', () => {
    expect(formatarCorpoEntrega('{"a":1}')).toBe('{\n  "a": 1\n}');
    expect(formatarCorpoEntrega('<script>x</script>')).toBe('<script>x</script>');
  });

  it('reconhece recurso que sumiu e webhook não encontrado', () => {
    expect(recursoSumiu(erro(404, 'API_CHAVE_NAO_ENCONTRADA'))).toBe(true);
    expect(recursoSumiu(erro(422, 'WEBHOOK_INATIVO'))).toBe(false);
    expect(recursoSumiu(new Error('x'))).toBe(false);
    expect(webhookNaoEncontrado(erro(404, 'WEBHOOK_NAO_ENCONTRADO'))).toBe(true);
    expect(webhookNaoEncontrado(erro(400, 'VALIDACAO_ENTRADA_INVALIDA'))).toBe(true);
    expect(webhookNaoEncontrado(erro(500, 'INTERNO'))).toBe(false);
    expect(webhookNaoEncontrado(null)).toBe(false);
  });
});
