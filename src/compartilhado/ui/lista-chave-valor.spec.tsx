import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListaChaveValor } from './lista-chave-valor';

describe('ListaChaveValor', () => {
  it('renderiza pares de termo e definição', () => {
    render(<ListaChaveValor itens={[{ chave: 'Perfil', valor: 'Admin' }]} />);
    expect(screen.getByRole('term')).toHaveTextContent('Perfil');
    expect(screen.getByRole('definition')).toHaveTextContent('Admin');
  });
});
