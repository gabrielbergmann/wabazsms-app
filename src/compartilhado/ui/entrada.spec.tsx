import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Entrada } from './entrada';

describe('Entrada', () => {
  it('Entrada fora de um campo e com ícone e sufixo', () => {
    render(<Entrada aria-label="Busca" icone={<svg />} sufixo={<span>kg</span>} tamanho="sm" />);
    expect(screen.getByRole('textbox', { name: 'Busca' }).className).toContain('pl-[33px]');
    expect(screen.getByText('kg')).toBeInTheDocument();
  });
});
