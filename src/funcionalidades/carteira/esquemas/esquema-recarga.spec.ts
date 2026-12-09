import { describe, expect, it } from 'vitest';
import {
  criarEsquemaRecarga,
  MENSAGEM_VALOR_OBRIGATORIO,
  mensagemLimiteRecarga,
  valoresSugeridos,
} from './esquema-recarga';

const LIMITES = { minimaCentavos: 1_000, maximaCentavos: 200_000 };

function erro(valor: unknown): string | undefined {
  const resultado = criarEsquemaRecarga(LIMITES).safeParse({ valorCentavos: valor });
  return resultado.success ? undefined : resultado.error.issues[0]?.message;
}

describe('esquema da recarga', () => {
  it('aceita valores dentro dos limites da API', () => {
    expect(erro(1_000)).toBeUndefined();
    expect(erro(5_000)).toBeUndefined();
    expect(erro(200_000)).toBeUndefined();
  });

  it('fora do limite mostra a faixa com os valores da API', () => {
    expect(mensagemLimiteRecarga(LIMITES)).toBe('Informe um valor entre R$ 10,00 e R$ 2.000,00');
    expect(erro(500)).toBe('Informe um valor entre R$ 10,00 e R$ 2.000,00');
    expect(erro(200_001)).toBe('Informe um valor entre R$ 10,00 e R$ 2.000,00');
  });

  it('sem valor pede para escolher', () => {
    expect(erro(null)).toBe(MENSAGEM_VALOR_OBRIGATORIO);
  });

  it('sugere só o que cabe nos limites', () => {
    expect(valoresSugeridos(LIMITES)).toEqual([5_000, 10_000, 20_000, 50_000]);
    expect(valoresSugeridos({ minimaCentavos: 6_000, maximaCentavos: 30_000 })).toEqual([
      10_000, 20_000,
    ]);
  });
});
