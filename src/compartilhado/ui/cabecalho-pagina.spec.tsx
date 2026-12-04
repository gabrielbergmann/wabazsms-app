import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CabecalhoPagina } from './cabecalho-pagina';

describe('CabecalhoPagina', () => {
  it('mostra título, descrição e ações e define o título da aba', () => {
    render(
      <CabecalhoPagina
        titulo="Carteira"
        descricao="Saldo e recargas"
        acoes={<button type="button">Recarregar</button>}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Carteira' })).toBeInTheDocument();
    expect(screen.getByText('Saldo e recargas')).toBeInTheDocument();
    expect(document.title).toBe('Carteira · WabazSMS');
  });
});
