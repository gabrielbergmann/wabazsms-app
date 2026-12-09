import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { AtalhoRecarga, TEXTO_PEDIR_RECARGA } from './atalho-recarga';

function montar(perfil: 'ADMIN' | 'OPERADOR') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(
    getObterSessaoAtualQueryKey(),
    sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste(perfil) }),
  );
  return renderizar(<AtalhoRecarga />, { cliente });
}

describe('AtalhoRecarga', () => {
  it('leva à recarga quem tem carteira:recarregar', () => {
    montar('ADMIN');
    expect(screen.getByRole('link', { name: 'Adicionar saldo' })).toHaveAttribute(
      'href',
      '/carteira/recarga',
    );
  });

  it('sem a permissão, pede a quem pode recarregar', () => {
    montar('OPERADOR');
    expect(screen.queryByRole('link', { name: 'Adicionar saldo' })).toBeNull();
    expect(screen.getByText(TEXTO_PEDIR_RECARGA)).toBeVisible();
  });
});
