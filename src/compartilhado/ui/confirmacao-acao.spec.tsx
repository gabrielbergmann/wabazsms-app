import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmacaoAcao } from './confirmacao-acao';

describe('ConfirmacaoAcao', () => {
  it('confirma e cancela', async () => {
    const aoConfirmar = vi.fn();
    const aoMudarAberto = vi.fn();
    render(
      <ConfirmacaoAcao
        aberto
        aoMudarAberto={aoMudarAberto}
        titulo="Sair da conta?"
        rotuloConfirmar="Sair"
        variante="perigo"
        aoConfirmar={aoConfirmar}
      >
        Resumo
      </ConfirmacaoAcao>,
    );
    expect(await screen.findByRole('dialog', { name: 'Sair da conta?' })).toHaveTextContent(
      'Resumo',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));
    expect(aoConfirmar).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(aoMudarAberto).toHaveBeenCalledWith(false);
  });

  it('carregando bloqueia cancelar e repetir', async () => {
    render(
      <ConfirmacaoAcao
        aberto
        aoMudarAberto={vi.fn()}
        titulo="Comprar?"
        rotuloConfirmar="Comprar"
        variante="destaque"
        carregando
        aoConfirmar={vi.fn()}
      />,
    );
    await screen.findByRole('dialog');
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Comprar' })).toBeDisabled();
  });
});
