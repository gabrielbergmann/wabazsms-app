import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Cartao } from './cartao';

describe('Cartao', () => {
  it('mostra título, subtítulo, ações e conteúdo', () => {
    render(
      <Cartao
        titulo="Pedidos"
        subtitulo="últimos 7 dias"
        acoes={<button type="button">Ver</button>}
      >
        Conteúdo
      </Cartao>,
    );
    expect(screen.getByRole('heading', { name: 'Pedidos' })).toBeInTheDocument();
    expect(screen.getByText('últimos 7 dias')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver' })).toBeInTheDocument();
    expect(screen.getByText('Conteúdo')).toBeInTheDocument();
  });

  it('sem cabeçalho e sem preenchimento', () => {
    const { container } = render(<Cartao preenchido={false}>Tabela</Cartao>);
    expect(container.querySelector('header')).toBeNull();
    expect(screen.getByText('Tabela').className).not.toContain('p-[18px]');
  });
});
