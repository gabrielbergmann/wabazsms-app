import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatarContagem, useContagemRegressiva } from './use-contagem-regressiva';

const AGORA = new Date('2026-12-03T15:00:00.000Z');

describe('useContagemRegressiva', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(AGORA);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('conta de segundo em segundo até zero e para o intervalo', () => {
    const alvo = new Date(AGORA.getTime() + 125_000).toISOString();
    const { result } = renderHook(() => useContagemRegressiva(alvo));
    expect(result.current).toEqual({ segundosRestantes: 125, texto: '02:05', terminou: false });
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(result.current.texto).toBe('02:04');
    act(() => {
      vi.advanceTimersByTime(124_000);
    });
    expect(result.current).toEqual({ segundosRestantes: 0, texto: '00:00', terminou: true });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('sem data (ou data inválida) já terminou e não cria intervalo', () => {
    const { result } = renderHook(() => useContagemRegressiva(null));
    expect(result.current.terminou).toBe(true);
    const invalida = renderHook(() => useContagemRegressiva('xpto'));
    expect(invalida.result.current.texto).toBe('00:00');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('limpa o intervalo ao desmontar', () => {
    const alvo = new Date(AGORA.getTime() + 60_000).toISOString();
    const { unmount } = renderHook(() => useContagemRegressiva(alvo));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('formata minutos acima de 59', () => {
    expect(formatarContagem(7_500)).toBe('125:00');
  });
});
