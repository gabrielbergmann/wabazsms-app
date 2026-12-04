import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ResumoValores } from './resumo-valores';

describe('ResumoValores', () => {
  it('lista termos e valores e destaca o total', () => {
    render(
      <ResumoValores
        linhas={[{ rotulo: 'Nível', valor: 'Básico' }]}
        total={{ rotulo: 'Total', valor: 'R$ 13,00' }}
      />,
    );
    expect(screen.getAllByRole('term').map((termo) => termo.textContent)).toEqual([
      'Nível',
      'Total',
    ]);
    expect(screen.getByText('R$ 13,00').parentElement?.className).toContain('font-[620]');
  });

  it('funciona sem total', () => {
    render(<ResumoValores linhas={[{ rotulo: 'A', valor: '1' }]} />);
    expect(screen.getAllByRole('definition')).toHaveLength(1);
  });
});
