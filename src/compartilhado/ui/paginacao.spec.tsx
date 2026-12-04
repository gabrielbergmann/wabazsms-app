import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Paginacao, paginasVisiveis } from './paginacao';

describe('Paginacao', () => {
  it('calcula as páginas visíveis com reticências', () => {
    expect(paginasVisiveis(1, 1)).toEqual([1]);
    expect(paginasVisiveis(1, 3)).toEqual([1, 2, 3]);
    expect(paginasVisiveis(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10]);
  });

  it('mostra o intervalo e navega', async () => {
    const aoMudar = vi.fn();
    render(<Paginacao pagina={2} tamanho={10} total={42} aoMudar={aoMudar} />);
    expect(screen.getByRole('navigation', { name: 'Paginação' })).toHaveTextContent(
      'Mostrando 11–20 de 42',
    );
    expect(screen.getByRole('button', { name: 'Página 2' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
    await userEvent.click(screen.getByRole('button', { name: 'Página anterior' }));
    await userEvent.click(screen.getByRole('button', { name: 'Página 5' }));
    expect(aoMudar.mock.calls).toEqual([[3], [1], [5]]);
  });

  it('desabilita as setas nas pontas e trata lista vazia', () => {
    render(<Paginacao pagina={1} tamanho={10} total={0} aoMudar={vi.fn()} />);
    expect(screen.getByText('Mostrando 0–0 de 0')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Próxima página' })).toBeDisabled();
  });
});
