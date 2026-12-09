import { describe, expect, it } from 'vitest';
import {
  corpoCotacao,
  criarEsquemaCotacao,
  formatarCotacao,
  MENSAGEM_COTACAO_CASAS,
  MENSAGEM_COTACAO_FAIXA,
  MENSAGEM_COTACAO_FORMATO,
  MENSAGEM_REFERENCIA,
} from './cotacao';
import { corpoCredenciais, esquemaCredenciais } from './credenciais';
import { erroDoMotivo, MENSAGEM_MOTIVO } from './motivo';
import {
  criarEsquemaValorEstorno,
  erroDoValor,
  esquemaPreco,
  esquemaValorAjuste,
  MENSAGEM_PRECO,
  MENSAGEM_VALOR_AJUSTE,
} from './valores';

function erroCotacao(valor: string, referenciaEm = '2026-12-03') {
  const resultado = criarEsquemaCotacao('2026-12-08').safeParse({ valor, referenciaEm });
  return resultado.success ? undefined : resultado.error.issues[0]?.message;
}

describe('esquema da cotação (RF17, ADR-004)', () => {
  it('aceita de 1 a 20 com até 4 casas', () => {
    expect(erroCotacao('5,4321')).toBeUndefined();
    expect(erroCotacao('1')).toBeUndefined();
    expect(erroCotacao('20,0')).toBeUndefined();
  });

  it('recusa formato, casas, faixa e data futura', () => {
    expect(erroCotacao('5.43')).toBe(MENSAGEM_COTACAO_FORMATO);
    expect(erroCotacao('')).toBe(MENSAGEM_COTACAO_FORMATO);
    expect(erroCotacao('5,43215')).toBe(MENSAGEM_COTACAO_CASAS);
    expect(erroCotacao('0,99')).toBe(MENSAGEM_COTACAO_FAIXA);
    expect(erroCotacao('20,0001')).toBe(MENSAGEM_COTACAO_FAIXA);
    expect(erroCotacao('5,4', '2026-12-09')).toBe(MENSAGEM_REFERENCIA);
    expect(erroCotacao('5,4', '')).toBe(MENSAGEM_REFERENCIA);
  });

  it('monta o corpo com ponto decimal e formata para exibição', () => {
    expect(corpoCotacao({ valor: ' 5,4321 ', referenciaEm: '2026-12-03' })).toEqual({
      valor: '5.4321',
      referenciaEm: '2026-12-03',
    });
    expect(formatarCotacao('5.432100')).toBe('5,4321');
    expect(formatarCotacao('5.0000')).toBe('5');
    expect(formatarCotacao('5')).toBe('5');
  });
});

describe('valores de dinheiro', () => {
  it('preço de R$ 1,00 a R$ 1.000,00 (ADR-013 da API)', () => {
    expect(erroDoValor(esquemaPreco, 100)).toBeUndefined();
    expect(erroDoValor(esquemaPreco, 100_000)).toBeUndefined();
    expect(erroDoValor(esquemaPreco, 99)).toBe(MENSAGEM_PRECO);
    expect(erroDoValor(esquemaPreco, 100_001)).toBe(MENSAGEM_PRECO);
    expect(erroDoValor(esquemaPreco, null)).toBe(MENSAGEM_PRECO);
  });

  it('ajuste maior que zero (RF21)', () => {
    expect(erroDoValor(esquemaValorAjuste, 1)).toBeUndefined();
    expect(erroDoValor(esquemaValorAjuste, 0)).toBe(MENSAGEM_VALOR_AJUSTE);
    expect(erroDoValor(esquemaValorAjuste, null)).toBe(MENSAGEM_VALOR_AJUSTE);
  });

  it('estorno de 1 centavo até o máximo (RF28)', () => {
    const esquema = criarEsquemaValorEstorno(1_000);
    expect(erroDoValor(esquema, 1_000)).toBeUndefined();
    expect(erroDoValor(esquema, 1_001)).toMatch(/R\$ 10,00/);
    expect(erroDoValor(esquema, 0)).toMatch(/R\$ 10,00/);
  });
});

describe('motivo (RF24)', () => {
  it('10 a 500 caracteres, sem contar espaços das pontas', () => {
    expect(erroDoMotivo('123456789')).toBe(MENSAGEM_MOTIVO);
    expect(erroDoMotivo('  123456789  ')).toBe(MENSAGEM_MOTIVO);
    expect(erroDoMotivo('1234567890')).toBeUndefined();
    expect(erroDoMotivo('x'.repeat(500))).toBeUndefined();
    expect(erroDoMotivo('x'.repeat(501))).toBe(MENSAGEM_MOTIVO);
  });
});

describe('credenciais (RF12, ADR-003)', () => {
  it('exige a credencial e omite o segredo vazio', () => {
    expect(esquemaCredenciais.safeParse({ credencial: '', segredoWebhook: '' }).success).toBe(
      false,
    );
    expect(corpoCredenciais({ credencial: 'abc', segredoWebhook: '' })).toEqual({
      credenciais: { credencial: 'abc' },
    });
    expect(corpoCredenciais({ credencial: 'abc', segredoWebhook: 'xyz' })).toEqual({
      credenciais: { credencial: 'abc', segredoWebhook: 'xyz' },
    });
  });
});
