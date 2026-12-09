import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeloStatusPedido } from './selo-status-pedido';

describe('SeloStatusPedido', () => {
  it('mostra o rótulo do status e pulsa enquanto espera o código', () => {
    const { container, rerender } = render(<SeloStatusPedido status="AGUARDANDO_CODIGO" />);
    expect(screen.getByText('Aguardando código')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulsar')).not.toBeNull();
    rerender(<SeloStatusPedido status="CONCLUIDO" />);
    expect(screen.getByText('Concluído')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulsar')).toBeNull();
  });
});
