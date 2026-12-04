import { useQueryClient } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { exibirToast } from '@/compartilhado/ui/toast';
import { criarClienteTeste } from '@/testes/renderizar';
import { Provedores } from './provedores';

function Filho() {
  const cliente = useQueryClient();
  return (
    <p>{cliente.getDefaultOptions().queries?.retry === false ? 'cliente de teste' : 'outro'}</p>
  );
}

describe('Provedores', () => {
  it('entrega o QueryClient e monta a região de toasts', () => {
    render(
      <Provedores cliente={criarClienteTeste()}>
        <Filho />
      </Provedores>,
    );
    expect(screen.getByText('cliente de teste')).toBeInTheDocument();
    act(() => {
      exibirToast({ tom: 'info', titulo: 'Olá' });
    });
    expect(screen.getByRole('status')).toHaveTextContent('Olá');
  });
});
