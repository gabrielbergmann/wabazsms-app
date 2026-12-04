import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BotaoCopiar } from './botao-copiar';

describe('BotaoCopiar', () => {
  it('copia, mostra "Copiado" e volta depois de 2 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    render(<BotaoCopiar texto="482913" />);
    await usuario.click(screen.getByRole('button', { name: 'Copiar' }));
    await expect(navigator.clipboard.readText()).resolves.toBe('482913');
    expect(screen.getByRole('button', { name: 'Copiado' })).toBeInTheDocument();
    expect(screen.getByText('Copiado para a área de transferência.')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2_000);
    });
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('só com ícone usa o rótulo como nome', () => {
    render(<BotaoCopiar texto="x" somenteIcone rotulo="Copiar ID" />);
    expect(screen.getByRole('button', { name: 'Copiar ID' })).toBeInTheDocument();
  });

  it('não marca copiado quando a área de transferência recusa', async () => {
    const usuario = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('negado'));
    render(<BotaoCopiar texto="x" />);
    await usuario.click(screen.getByRole('button', { name: 'Copiar' }));
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeInTheDocument();
  });
});
