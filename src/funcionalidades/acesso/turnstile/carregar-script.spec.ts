import { afterEach, describe, expect, it, vi } from 'vitest';
import { instalarTurnstileFalso, removerTurnstileFalso } from '@/testes/turnstile-falso';

async function carregarModulo() {
  vi.resetModules();
  return import('./carregar-script');
}

function scriptDoTurnstile() {
  return document.head.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com"]');
}

describe('carregarTurnstile', () => {
  afterEach(() => {
    removerTurnstileFalso();
    scriptDoTurnstile()?.remove();
    vi.useRealTimers();
  });

  it('com a API já na página, não pede o script de novo', async () => {
    const falso = instalarTurnstileFalso();
    const { carregarTurnstile } = await carregarModulo();
    await expect(carregarTurnstile()).resolves.toBe(falso);
    expect(scriptDoTurnstile()).toBeNull();
  });

  it('insere o script uma única vez e resolve quando a API aparece', async () => {
    const { carregarTurnstile, URL_SCRIPT_TURNSTILE } = await carregarModulo();
    const primeira = carregarTurnstile();
    const segunda = carregarTurnstile();
    expect(primeira).toBe(segunda);
    const script = scriptDoTurnstile();
    expect(script?.src).toBe(URL_SCRIPT_TURNSTILE);
    const falso = instalarTurnstileFalso();
    script?.dispatchEvent(new Event('load'));
    await expect(primeira).resolves.toBe(falso);
  });

  it('falha se o script carregar sem a API e tenta de novo na próxima chamada', async () => {
    const { carregarTurnstile } = await carregarModulo();
    const tentativa = carregarTurnstile();
    scriptDoTurnstile()?.dispatchEvent(new Event('load'));
    await expect(tentativa).rejects.toThrow('sem a API');
    expect(scriptDoTurnstile()).toBeNull();
    const nova = carregarTurnstile();
    expect(nova).not.toBe(tentativa);
    scriptDoTurnstile()?.dispatchEvent(new Event('error'));
    await expect(nova).rejects.toThrow('não carregou');
  });

  it('desiste depois de 10 s sem resposta (RF08)', async () => {
    vi.useFakeTimers();
    const { carregarTurnstile, TEMPO_LIMITE_SCRIPT_MS } = await carregarModulo();
    const tentativa = carregarTurnstile();
    const verificacao = expect(tentativa).rejects.toThrow('tempo limite');
    await vi.advanceTimersByTimeAsync(TEMPO_LIMITE_SCRIPT_MS);
    await verificacao;
  });
});
