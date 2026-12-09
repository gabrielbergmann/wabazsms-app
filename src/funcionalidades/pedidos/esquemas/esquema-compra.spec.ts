import { describe, expect, it } from 'vitest';
import { corpoDaCompra, ESTADO_INICIAL_COMPRA, esquemaCompra } from './esquema-compra';

const WABA = { wabaId: '0193a1b2-0000-7000-8000-00000000abcd', nomeExibicao: 'Loja Centro' };

describe('esquema da compra', () => {
  it('exige nível e aceite marcado', () => {
    expect(esquemaCompra.safeParse(ESTADO_INICIAL_COMPRA).success).toBe(false);
    const semAceite = esquemaCompra.safeParse({
      nivel: 'SILVER',
      aceite: false,
      ativacaoWaba: null,
    });
    expect(semAceite.error?.issues[0]?.message).toBe(
      'Marque o aceite da regra de venda concluída.',
    );
    expect(
      esquemaCompra.safeParse({ nivel: 'SILVER', aceite: true, ativacaoWaba: null }).success,
    ).toBe(true);
  });

  it('valida a ativação na WABA pelo contrato', () => {
    expect(
      esquemaCompra.safeParse({
        nivel: 'GOLD',
        aceite: true,
        ativacaoWaba: { wabaId: 'x', nomeExibicao: 'ab' },
      }).success,
    ).toBe(false);
  });

  it('monta o corpo só com a ativação preenchida', () => {
    expect(corpoDaCompra({ nivel: 'SILVER', aceite: true, ativacaoWaba: null })).toEqual({
      nivel: 'SILVER',
      aceiteVendaConcluida: true,
    });
    expect(corpoDaCompra({ nivel: 'GOLD', aceite: true, ativacaoWaba: WABA })).toEqual({
      nivel: 'GOLD',
      aceiteVendaConcluida: true,
      ativacaoWaba: WABA,
    });
  });
});
