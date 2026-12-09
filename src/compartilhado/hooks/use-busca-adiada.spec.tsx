import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBuscaAdiada } from './use-busca-adiada';

afterEach(() => {
  vi.useRealTimers();
});

describe('useBuscaAdiada', () => {
  it('confirma só o último texto, sem espaços, depois do atraso', () => {
    vi.useFakeTimers();
    const aoConfirmar = vi.fn();
    const { result } = renderHook(() => useBuscaAdiada('', aoConfirmar, 300));

    act(() => {
      result.current.mudar('ac');
    });
    act(() => {
      vi.advanceTimersByTime(200);
      result.current.mudar('acme ');
    });
    expect(result.current.texto).toBe('acme ');
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(aoConfirmar).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(aoConfirmar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).toHaveBeenCalledWith('acme');
  });

  it('acompanha a URL quando ela muda por fora e cancela ao desmontar', () => {
    vi.useFakeTimers();
    const aoConfirmar = vi.fn();
    const { result, rerender, unmount } = renderHook(
      ({ valor }) => useBuscaAdiada(valor, aoConfirmar),
      { initialProps: { valor: 'acme' } },
    );
    expect(result.current.texto).toBe('acme');
    rerender({ valor: '' });
    expect(result.current.texto).toBe('');

    act(() => {
      result.current.mudar('x');
    });
    unmount();
    vi.runAllTimers();
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it('o temporizador chama o aoConfirmar mais novo (vários campos na mesma barra)', () => {
    vi.useFakeTimers();
    const antigo = vi.fn();
    const novo = vi.fn();
    const { result, rerender } = renderHook(({ confirmar }) => useBuscaAdiada('', confirmar, 300), {
      initialProps: { confirmar: antigo },
    });

    act(() => {
      result.current.mudar('acme');
    });
    rerender({ confirmar: novo });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(antigo).not.toHaveBeenCalled();
    expect(novo).toHaveBeenCalledWith('acme');
  });
});
