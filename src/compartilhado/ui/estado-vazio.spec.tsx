import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EstadoVazio } from './estado-vazio';

describe('EstadoVazio', () => {
  it('mostra título, descrição e ação', () => {
    render(
      <EstadoVazio
        titulo="Nenhum pedido"
        descricao="Compre um número."
        acao={<button type="button">Comprar</button>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Nenhum pedido' })).toBeInTheDocument();
    expect(screen.getByText('Compre um número.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Comprar' })).toBeInTheDocument();
  });

  it('usa o ícone recebido', () => {
    render(<EstadoVazio titulo="Vazio" icone={<svg data-testid="icone" />} />);
    expect(screen.getByTestId('icone')).toBeInTheDocument();
  });
});
