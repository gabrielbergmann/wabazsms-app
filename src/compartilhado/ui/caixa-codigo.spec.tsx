import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CaixaCodigo } from './caixa-codigo';

describe('CaixaCodigo', () => {
  it('mostra o código e o botão de copiar', () => {
    render(<CaixaCodigo codigo="482913" />);
    expect(screen.getByText('482913')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument();
  });

  it('enquanto espera, mostra o aguardando sem botão', () => {
    render(<CaixaCodigo codigo={null} />);
    expect(screen.getByRole('status')).toHaveTextContent('Aguardando código…');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
