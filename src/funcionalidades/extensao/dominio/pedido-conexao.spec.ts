import { describe, expect, it } from 'vitest';
import { enderecoRetornoSeguro, lerPedidoConexao } from './pedido-conexao';

const ID = 'abcdefghijklmnopabcdefghijklmnop';
const DESAFIO = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const ESTADO = 'estado-da-extensao-0123456789';

const busca = (alteracoes: Record<string, string | null> = {}) => {
  const parametros = new URLSearchParams({ extensao: ID, desafio: DESAFIO, estado: ESTADO });
  for (const [nome, valor] of Object.entries(alteracoes)) {
    if (valor === null) parametros.delete(nome);
    else parametros.set(nome, valor);
  }
  return parametros;
};

describe('lerPedidoConexao (RF07)', () => {
  it('lê os três parâmetros no formato do contrato', () => {
    expect(lerPedidoConexao(busca())).toEqual({
      extensaoId: ID,
      desafio: DESAFIO,
      estado: ESTADO,
    });
  });

  it.each([
    ['sem extensao', { extensao: null }],
    ['sem desafio', { desafio: null }],
    ['sem estado', { estado: null }],
    ['extensao com letra fora de a-p', { extensao: `${ID.slice(0, 31)}z` }],
    ['desafio curto', { desafio: 'abc' }],
    ['estado curto', { estado: 'abc' }],
    ['estado com caractere inválido', { estado: `${ESTADO}&x=1` }],
  ])('recusa %s', (_nome, alteracoes) => {
    expect(lerPedidoConexao(busca(alteracoes))).toBeNull();
  });

  it('recusa parâmetro repetido', () => {
    const repetido = busca();
    repetido.append('extensao', ID);
    expect(lerPedidoConexao(repetido)).toBeNull();
  });
});

describe('enderecoRetornoSeguro (RF05)', () => {
  const correto = `https://${ID}.chromiumapp.org/conectar?codigo=abc&estado=${ESTADO}`;

  it('aceita o endereço da extensão que pediu', () => {
    expect(enderecoRetornoSeguro(correto, ID)).toBe(correto);
  });

  it.each([
    'https://exemplo.com',
    `http://${ID}.chromiumapp.org/conectar`,
    `https://${ID}.chromiumapp.org.exemplo.com/conectar`,
    `https://${ID}.chromiumapp.org@exemplo.com/conectar`,
    `https://usuario@${ID}.chromiumapp.org/conectar`,
    `https://:senha@${ID}.chromiumapp.org/conectar`,
    `https://${ID}.chromiumapp.org:8443/conectar`,
    `https://ponmlkjihgfedcbaponmlkjihgfedcba.chromiumapp.org/conectar`,
    'javascript:alert(1)',
    '/conectar',
    '',
  ])('recusa %s', (endereco) => {
    expect(enderecoRetornoSeguro(endereco, ID)).toBeNull();
  });

  it('recusa quando o id pedido não é de extensão', () => {
    expect(enderecoRetornoSeguro('https://abc.chromiumapp.org/', 'abc')).toBeNull();
  });
});
