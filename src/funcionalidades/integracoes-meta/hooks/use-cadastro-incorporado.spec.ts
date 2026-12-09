import { describe, expect, it } from 'vitest';
import { CONFIGURACAO_META_DESATIVADA, configuracaoMetaDeTeste, FINISH } from '@/testes/meta';
import { lerMensagemCadastro, opcoesLogin, sdkConfiguravel } from './use-cadastro-incorporado';

const META = 'https://www.facebook.com';

describe('ouvinte do Cadastro Incorporado (RF04, ADR-003)', () => {
  it('ignora origem fora da Meta, mesmo com o tipo certo', () => {
    expect(
      lerMensagemCadastro({ origin: 'https://evil.example', data: JSON.stringify(FINISH) }),
    ).toBeNull();
    expect(
      lerMensagemCadastro({ origin: 'https://evilfacebook.com', data: JSON.stringify(FINISH) }),
    ).toBeNull();
  });

  it('com FINISH da Meta, guarda os três ids', () => {
    expect(lerMensagemCadastro({ origin: META, data: JSON.stringify(FINISH) })).toEqual({
      tipo: 'concluido',
      ids: {
        metaBmId: '111111111111111',
        metaWabaId: '222222222222222',
        metaNumeroTelefoneId: '333333333333333',
      },
    });
    // web.facebook.com também vale; o dado pode vir já como objeto.
    const semNumero = { ...FINISH, data: { business_id: '1', waba_id: '2' } };
    expect(lerMensagemCadastro({ origin: 'https://web.facebook.com', data: semNumero })).toEqual({
      tipo: 'concluido',
      ids: { metaBmId: '1', metaWabaId: '2' },
    });
  });

  it('CANCEL, ERROR e FINISH sem ids descartam; outros tipos e eventos são ignorados', () => {
    const tipo = 'WA_EMBEDDED_SIGNUP';
    expect(
      lerMensagemCadastro({ origin: META, data: JSON.stringify({ type: tipo, event: 'CANCEL' }) }),
    ).toEqual({ tipo: 'descartar' });
    expect(lerMensagemCadastro({ origin: META, data: { type: tipo, event: 'ERROR' } })).toEqual({
      tipo: 'descartar',
    });
    expect(
      lerMensagemCadastro({
        origin: META,
        data: { type: tipo, event: 'FINISH', data: { waba_id: 'x' } },
      }),
    ).toEqual({ tipo: 'descartar' });
    expect(lerMensagemCadastro({ origin: META, data: { type: tipo, event: 'OUTRO' } })).toBeNull();
    expect(
      lerMensagemCadastro({ origin: META, data: { type: 'OUTRO', event: 'FINISH' } }),
    ).toBeNull();
    expect(lerMensagemCadastro({ origin: META, data: 'não é json' })).toBeNull();
  });
});

describe('opções do FB.login (RF05) e configuração', () => {
  it('usa config_id, code, override e a versão do Cadastro Incorporado', () => {
    expect(opcoesLogin({ configId: '987', embeddedSignupVersao: 'v4' })).toEqual({
      config_id: '987',
      response_type: 'code',
      override_default_response_type: true,
      extras: { setup: {}, version: 'v4' },
    });
    expect(opcoesLogin({ configId: '987', embeddedSignupVersao: null }).extras).toEqual({
      setup: {},
    });
  });

  it('só oferece o SDK com a integração habilitada e completa', () => {
    expect(sdkConfiguravel(undefined)).toBeNull();
    expect(sdkConfiguravel(CONFIGURACAO_META_DESATIVADA)).toBeNull();
    expect(sdkConfiguravel(configuracaoMetaDeTeste({ appId: null }))).toBeNull();
    expect(sdkConfiguravel(configuracaoMetaDeTeste())).toEqual({
      appId: '1234567890',
      configId: '9876543210',
      graphVersao: 'v27.0',
      embeddedSignupVersao: 'v4',
    });
  });
});
