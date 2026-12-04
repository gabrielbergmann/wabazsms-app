import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DURACAO_PADRAO_MS, exibirToast, fecharToast, Toaster } from './toast';

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra sucesso na região educada e erro na assertiva, com código de rastreio', () => {
    render(<Toaster />);
    act(() => {
      exibirToast({ tom: 'sucesso', titulo: 'Recarga confirmada', descricao: 'R$ 50,00' });
      exibirToast({ tom: 'erro', titulo: 'Saldo insuficiente', codigoRastreio: 'xyz' });
    });
    expect(screen.getByRole('status')).toHaveTextContent('Recarga confirmadaR$ 50,00');
    expect(screen.getByRole('alert')).toHaveTextContent('Saldo insuficiente');
    expect(screen.getByRole('alert')).toHaveTextContent('Código de rastreio: xyz');
  });

  it('some sozinho depois de 5 s', () => {
    render(<Toaster />);
    act(() => {
      exibirToast({ tom: 'info', titulo: 'Número reservado' });
    });
    expect(screen.getByText('Número reservado')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(DURACAO_PADRAO_MS);
    });
    expect(screen.queryByText('Número reservado')).toBeNull();
  });

  it('fecha pelo botão e por id, e guarda no máximo 4', async () => {
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    render(<Toaster />);
    let id = 0;
    act(() => {
      for (let i = 1; i <= 5; i++) id = exibirToast({ tom: 'info', titulo: `Aviso ${String(i)}` });
    });
    expect(screen.queryByText('Aviso 1')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Fechar aviso' })).toHaveLength(4);
    act(() => {
      fecharToast(id);
    });
    expect(screen.queryByText('Aviso 5')).toBeNull();
    await usuario.click(screen.getAllByRole('button', { name: 'Fechar aviso' })[0]!);
    expect(screen.getAllByRole('button', { name: 'Fechar aviso' })).toHaveLength(2);
  });

  it('ação do toast executa e fecha o aviso', async () => {
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    const aoClicar = vi.fn();
    render(<Toaster />);
    act(() => {
      exibirToast({ tom: 'erro', titulo: 'Ative a 2FA', acao: { rotulo: 'Ativar', aoClicar } });
    });
    await usuario.click(screen.getByRole('button', { name: 'Ativar' }));
    expect(aoClicar).toHaveBeenCalledOnce();
    expect(screen.queryByText('Ative a 2FA')).toBeNull();
  });
});
