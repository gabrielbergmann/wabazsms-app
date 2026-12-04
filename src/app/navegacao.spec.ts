import { afterEach, describe, expect, it, vi } from 'vitest';
import { navegar, registrarNavegacao } from './navegacao';

describe('navegacao', () => {
  afterEach(() => {
    registrarNavegacao(null);
    vi.unstubAllGlobals();
  });

  it('usa a função registrada pelo roteador', async () => {
    const funcao = vi.fn(() => Promise.resolve());
    registrarNavegacao(funcao);
    await navegar('/entrar');
    expect(funcao).toHaveBeenCalledWith('/entrar');
  });

  it('sem roteador, troca o endereço da página', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { assign });
    await navegar('/entrar');
    expect(assign).toHaveBeenCalledWith('/entrar');
  });
});
