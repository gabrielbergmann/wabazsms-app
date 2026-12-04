import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useChaveIdempotencia } from './use-chave-idempotencia';

describe('useChaveIdempotencia', () => {
  it('gera uma chave por intenção, mantém entre tentativas e descarta', () => {
    const { result, rerender } = renderHook(() => useChaveIdempotencia());
    expect(result.current.chave).toBeNull();
    let gerada = '';
    act(() => {
      gerada = result.current.nova();
    });
    expect(result.current.chave).toBe(gerada);
    expect(gerada).toMatch(/^[0-9a-f-]{36}$/);
    rerender();
    expect(result.current.chave).toBe(gerada);
    act(() => {
      result.current.descartar();
    });
    expect(result.current.chave).toBeNull();
  });
});
