import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Abas } from './abas';

const ABAS = [
  { valor: 'perfil', rotulo: 'Perfil', conteudo: <p>Dados do perfil</p> },
  { valor: 'seguranca', rotulo: 'Segurança', conteudo: <p>Senha e 2FA</p> },
] as const;

describe('Abas', () => {
  it('mostra a primeira aba e troca ao clicar', async () => {
    const aoMudar = vi.fn();
    render(<Abas rotulo="Conta" abas={ABAS} aoMudar={aoMudar} />);
    expect(screen.getByRole('tablist', { name: 'Conta' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Perfil' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Dados do perfil');
    await userEvent.click(screen.getByRole('tab', { name: 'Segurança' }));
    expect(aoMudar).toHaveBeenCalledWith('seguranca');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Senha e 2FA');
  });

  it('aceita valor controlado', () => {
    render(<Abas rotulo="Conta" abas={ABAS} valor="seguranca" />);
    expect(screen.getByRole('tab', { name: 'Segurança' })).toHaveAttribute('aria-selected', 'true');
  });
});
