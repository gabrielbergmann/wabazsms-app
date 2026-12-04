import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CartaoMetrica } from './cartao-metrica';

describe('CartaoMetrica', () => {
  it('mostra rótulo, valor e detalhe com tendência', () => {
    render(
      <CartaoMetrica rotulo="Saldo" valor="R$ 150,00" detalhe="+3 que ontem" tendencia="alta" />,
    );
    expect(screen.getByRole('heading', { name: 'Saldo' })).toBeInTheDocument();
    expect(screen.getByText('R$ 150,00')).toBeInTheDocument();
    expect(screen.getByText('+3 que ontem').className).toContain('text-destaque');
  });

  it('pinta tendência de baixa e omite detalhe ausente', () => {
    const { rerender } = render(
      <CartaoMetrica rotulo="Taxa" valor="94%" detalhe="-2" tendencia="baixa" />,
    );
    expect(screen.getByText('-2').className).toContain('text-perigo');
    rerender(<CartaoMetrica rotulo="Taxa" valor="94%" />);
    expect(screen.queryByText('-2')).toBeNull();
  });
});
