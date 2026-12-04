import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Segmentado } from './segmentado';

describe('Segmentado', () => {
  it('marca a opção ativa e troca ao clicar', async () => {
    const aoMudar = vi.fn();
    render(
      <Segmentado
        rotulo="Visão"
        valor="todos"
        aoMudar={aoMudar}
        opcoes={[
          { valor: 'todos', rotulo: 'Todos', contagem: 3 },
          { valor: 'abertos', rotulo: 'Abertos' },
        ]}
      />,
    );
    expect(screen.getByRole('group', { name: 'Visão' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todos 3' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Abertos' }));
    expect(aoMudar).toHaveBeenCalledWith('abertos');
  });
});
