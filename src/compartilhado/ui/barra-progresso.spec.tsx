import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarraProgresso } from './barra-progresso';

describe('BarraProgresso', () => {
  it('expõe o valor e limita entre 0 e 100', () => {
    const { rerender } = render(<BarraProgresso valor={140} rotulo="Uso" textoValor="140%" />);
    const barra = screen.getByRole('progressbar', { name: 'Uso' });
    expect(barra).toHaveAttribute('aria-valuenow', '100');
    expect(barra).toHaveAttribute('aria-valuetext', '140%');
    rerender(<BarraProgresso valor={-5} rotulo="Uso" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });
});
