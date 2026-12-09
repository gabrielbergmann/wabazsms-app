import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Stepper } from './stepper';

describe('Stepper', () => {
  it('marca a etapa atual e as concluídas', () => {
    render(<Stepper etapas={['Nível', 'Confirmação', 'Código']} atual={1} />);
    const lista = screen.getByRole('list', { name: 'Etapas' });
    expect(lista).toBeInTheDocument();
    expect(screen.getByText('Confirmação').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText('(concluída)').closest('li')).toHaveTextContent('Nível');
  });

  it('sem aoSelecionar, as etapas não são botões', () => {
    render(<Stepper etapas={['Nível', 'Código']} atual={0} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('com aoSelecionar, cada etapa vira um botão que informa o índice', async () => {
    const aoSelecionar = vi.fn();
    render(
      <Stepper etapas={['Empresa', 'Contato', 'Legal']} atual={1} aoSelecionar={aoSelecionar} />,
    );
    expect(screen.getByRole('button', { name: 'Contato' }).closest('li')).toHaveAttribute(
      'aria-current',
      'step',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Legal' }));
    expect(aoSelecionar).toHaveBeenCalledWith(2);
    expect(screen.getByRole('button', { name: /Empresa/ })).toHaveTextContent('(concluída)');
  });
});
