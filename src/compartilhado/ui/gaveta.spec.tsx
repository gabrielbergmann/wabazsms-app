import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Gaveta } from './gaveta';

describe('Gaveta', () => {
  it('é um diálogo lateral com título, descrição e rodapé; Esc fecha', async () => {
    const aoMudarAberto = vi.fn();
    render(
      <Gaveta
        aberto
        aoMudarAberto={aoMudarAberto}
        titulo="Detalhe do pedido"
        descricao="0193a1"
        rodape={<button type="button">Ok</button>}
      >
        Conteúdo
      </Gaveta>,
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Detalhe do pedido' });
    expect(dialogo).toHaveAccessibleDescription('0193a1');
    expect(dialogo).toHaveTextContent('Conteúdo');
    await userEvent.keyboard('{Escape}');
    expect(aoMudarAberto).toHaveBeenCalledWith(false, expect.anything());
  });

  it('à esquerda, com cabeçalho só para leitores de tela', async () => {
    render(
      <Gaveta aberto aoMudarAberto={vi.fn()} titulo="Menu" lado="esquerda" ocultarCabecalho>
        Itens
      </Gaveta>,
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Menu' });
    expect(dialogo).toHaveAttribute('data-side', 'left');
    expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
  });
});
