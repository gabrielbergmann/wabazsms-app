import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MenuAcoes } from './menu-acoes';

describe('MenuAcoes', () => {
  it('abre pelo gatilho e executa a ação escolhida', async () => {
    const verDetalhes = vi.fn();
    const cancelar = vi.fn();
    render(
      <MenuAcoes
        gatilho={<button type="button">Ações</button>}
        itens={[
          { tipo: 'titulo', rotulo: 'Pedido 0193' },
          { rotulo: 'Ver detalhes', aoSelecionar: verDetalhes, detalhe: 'Enter' },
          { rotulo: 'Atual', aoSelecionar: vi.fn(), marcado: true },
          { tipo: 'separador' },
          { rotulo: 'Cancelar pedido', aoSelecionar: cancelar, perigo: true },
          { rotulo: 'Bloqueado', aoSelecionar: vi.fn(), desabilitado: true },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Ações' }));
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(screen.getByText('Pedido 0193')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Atual/ })).toHaveTextContent('(atual)');
    expect(screen.getByRole('menuitem', { name: 'Bloqueado' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.click(screen.getByRole('menuitem', { name: /Ver detalhes/ }));
    expect(verDetalhes).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Ações' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Cancelar pedido' }));
    expect(cancelar).toHaveBeenCalledOnce();
  });
});
