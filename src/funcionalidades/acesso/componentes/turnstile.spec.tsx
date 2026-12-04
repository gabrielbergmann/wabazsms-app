import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  instalarTurnstileFalso,
  removerTurnstileFalso,
  TOKEN_TURNSTILE_TESTE,
} from '@/testes/turnstile-falso';
import * as carregar from '../turnstile/carregar-script';
import { MENSAGEM_FALHA_TURNSTILE, Turnstile, type ControleTurnstile } from './turnstile';

describe('Turnstile', () => {
  afterEach(() => {
    removerTurnstileFalso();
    vi.restoreAllMocks();
  });

  it('renderiza o widget com a ação e a chave de teste e repassa o token', async () => {
    const falso = instalarTurnstileFalso();
    const aoMudarToken = vi.fn();
    render(<Turnstile acao="login" aoMudarToken={aoMudarToken} />);
    expect(screen.getByRole('group', { name: 'Verificação de segurança' })).toBeInTheDocument();
    await waitFor(() => {
      expect(aoMudarToken).toHaveBeenCalledWith(TOKEN_TURNSTILE_TESTE);
    });
    const [opcoes] = [...falso.widgets.values()];
    expect(opcoes?.action).toBe('login');
    expect(opcoes?.sitekey).toBe('1x00000000000000000000AA');
    expect(opcoes?.language).toBe('pt-BR');
    expect(opcoes?.theme).toBe('light');
  });

  it('token vencido volta a nulo; reiniciar pede um novo (RF07)', async () => {
    const falso = instalarTurnstileFalso({ automatico: false });
    const aoMudarToken = vi.fn();
    const controle = createRef<ControleTurnstile>();
    render(<Turnstile acao="cadastro" aoMudarToken={aoMudarToken} ref={controle} />);
    await waitFor(() => {
      expect(falso.widgets.size).toBe(1);
    });
    falso.passar('abc');
    expect(aoMudarToken).toHaveBeenLastCalledWith('abc');
    falso.expirar();
    expect(aoMudarToken).toHaveBeenLastCalledWith(null);
    controle.current?.reiniciar();
    expect(falso.reinicios).toBe(1);
  });

  it('erro do widget mostra o aviso com "Tentar de novo" (RF08)', async () => {
    const falso = instalarTurnstileFalso({ automatico: false });
    const aoMudarToken = vi.fn();
    const { unmount } = render(<Turnstile acao="login" aoMudarToken={aoMudarToken} />);
    await waitFor(() => {
      expect(falso.widgets.size).toBe(1);
    });
    falso.falhar();
    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAGEM_FALHA_TURNSTILE);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => {
      expect(falso.widgets.size).toBe(1);
    });
    unmount();
    expect(falso.widgets.size).toBe(0);
  });

  it('script que não carrega também mostra o aviso', async () => {
    vi.spyOn(carregar, 'carregarTurnstile').mockRejectedValue(new Error('falhou'));
    render(<Turnstile acao="redefinicao" aoMudarToken={vi.fn()} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAGEM_FALHA_TURNSTILE);
  });
});
