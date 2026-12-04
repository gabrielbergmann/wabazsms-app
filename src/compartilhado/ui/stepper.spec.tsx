import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stepper } from './stepper';

describe('Stepper', () => {
  it('marca a etapa atual e as concluídas', () => {
    render(<Stepper etapas={['Nível', 'Confirmação', 'Código']} atual={1} />);
    const lista = screen.getByRole('list', { name: 'Etapas' });
    expect(lista).toBeInTheDocument();
    expect(screen.getByText('Confirmação').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText('(concluída)').closest('li')).toHaveTextContent('Nível');
  });
});
