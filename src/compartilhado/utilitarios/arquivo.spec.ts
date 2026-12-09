import { afterEach, describe, expect, it, vi } from 'vitest';
import { baixarArquivo } from './arquivo';

describe('baixarArquivo', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('clica num link de download temporário e revoga a URL depois', () => {
    vi.useFakeTimers();
    const criar = vi.fn(() => 'blob:arquivo-1');
    const revogar = vi.fn();
    Object.assign(URL, { createObjectURL: criar, revokeObjectURL: revogar });
    const cliques: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      cliques.push(this);
    });
    const arquivo = new Blob(['a;b'], { type: 'text/csv' });

    baixarArquivo(arquivo, 'extrato-2026-12-03.csv');

    expect(criar).toHaveBeenCalledWith(arquivo);
    expect(cliques).toHaveLength(1);
    expect(cliques[0]?.download).toBe('extrato-2026-12-03.csv');
    expect(cliques[0]?.getAttribute('href')).toBe('blob:arquivo-1');
    expect(document.querySelector('a[download]')).toBeNull();
    expect(revogar).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revogar).toHaveBeenCalledWith('blob:arquivo-1');
  });
});
