import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  concluirCarregamentoSdk,
  criarFacebookFalso,
  removerFacebookFalso,
  scriptsDoSdk,
} from '@/testes/meta';

async function carregarModulo() {
  vi.resetModules();
  return import('./sdk-facebook');
}

const CONFIGURACAO = { appId: '1234567890', graphVersao: 'v27.0' };

describe('carregarSdkFacebook (RF03, RNF01)', () => {
  afterEach(() => {
    removerFacebookFalso();
    vi.useRealTimers();
  });

  it('insere o script uma única vez e inicia o SDK com o appId e a versão', async () => {
    const { carregarSdkFacebook, URL_SDK_FACEBOOK } = await carregarModulo();
    const primeira = carregarSdkFacebook(CONFIGURACAO);
    const segunda = carregarSdkFacebook(CONFIGURACAO);
    expect(primeira).toBe(segunda);
    expect(scriptsDoSdk()).toHaveLength(1);
    expect(scriptsDoSdk()[0]?.src).toBe(URL_SDK_FACEBOOK);
    const falso = criarFacebookFalso();
    concluirCarregamentoSdk(falso);
    await expect(primeira).resolves.toBe(falso);
    expect(falso.inicios).toEqual([
      { appId: '1234567890', version: 'v27.0', xfbml: false, cookie: false },
    ]);
    // Com o SDK já na página, não pede o script de novo.
    await expect(carregarSdkFacebook(CONFIGURACAO)).resolves.toBe(falso);
    expect(scriptsDoSdk()).toHaveLength(1);
  });

  it('falha se o script não carregar e tenta de novo na próxima chamada', async () => {
    const { carregarSdkFacebook } = await carregarModulo();
    const tentativa = carregarSdkFacebook(CONFIGURACAO);
    scriptsDoSdk()[0]?.dispatchEvent(new Event('error'));
    await expect(tentativa).rejects.toThrow('não carregou');
    expect(scriptsDoSdk()).toHaveLength(0);
    const nova = carregarSdkFacebook(CONFIGURACAO);
    expect(nova).not.toBe(tentativa);
    window.fbAsyncInit?.();
    await expect(nova).rejects.toThrow('sem a API');
  });

  it('desiste depois do tempo limite', async () => {
    vi.useFakeTimers();
    const { carregarSdkFacebook, TEMPO_LIMITE_SDK_MS } = await carregarModulo();
    const tentativa = carregarSdkFacebook(CONFIGURACAO);
    const verificacao = expect(tentativa).rejects.toThrow('tempo limite');
    await vi.advanceTimersByTimeAsync(TEMPO_LIMITE_SDK_MS);
    await verificacao;
  });
});
