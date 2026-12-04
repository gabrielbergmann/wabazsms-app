import { describe, expect, it } from 'vitest';
import {
  atributosCampoCodigo,
  corpoCodigoDoisFatores,
  esquemaCodigoDoisFatores,
  MENSAGEM_CODIGO_APLICATIVO,
  MENSAGEM_CODIGO_RECUPERACAO,
} from './dois-fatores';

describe('código da verificação em duas etapas', () => {
  it('valida conforme o modo', () => {
    expect(
      esquemaCodigoDoisFatores.safeParse({ modo: 'aplicativo', codigo: '123456' }).success,
    ).toBe(true);
    expect(
      esquemaCodigoDoisFatores.safeParse({ modo: 'aplicativo', codigo: '12345' }).error?.issues[0]
        ?.message,
    ).toBe(MENSAGEM_CODIGO_APLICATIVO);
    expect(
      esquemaCodigoDoisFatores.safeParse({ modo: 'recuperacao', codigo: 'abcde-fghij' }).success,
    ).toBe(true);
    expect(
      esquemaCodigoDoisFatores.safeParse({ modo: 'recuperacao', codigo: '123456' }).error?.issues[0]
        ?.message,
    ).toBe(MENSAGEM_CODIGO_RECUPERACAO);
  });

  it('monta o corpo da API, com o código de recuperação em maiúsculas', () => {
    expect(corpoCodigoDoisFatores({ modo: 'aplicativo', codigo: ' 123456 ' })).toEqual({
      codigo: '123456',
    });
    expect(corpoCodigoDoisFatores({ modo: 'recuperacao', codigo: 'abcde-fghij' })).toEqual({
      codigoRecuperacao: 'ABCDE-FGHIJ',
    });
  });

  it('o campo usa teclado numérico e código único só no modo aplicativo', () => {
    expect(atributosCampoCodigo('aplicativo')).toMatchObject({
      inputMode: 'numeric',
      autoComplete: 'one-time-code',
      maxLength: 6,
    });
    expect(atributosCampoCodigo('recuperacao')).toMatchObject({ inputMode: 'text', maxLength: 11 });
  });
});
