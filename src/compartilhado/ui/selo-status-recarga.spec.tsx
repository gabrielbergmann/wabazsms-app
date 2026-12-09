import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeloStatusRecarga } from './selo-status-recarga';

describe('SeloStatusRecarga', () => {
  it('mostra o rótulo do status e pulsa enquanto aguarda o pagamento', () => {
    const { container, rerender } = render(<SeloStatusRecarga status="PENDENTE" />);
    expect(screen.getByText('Aguardando pagamento')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulsar')).not.toBeNull();
    rerender(<SeloStatusRecarga status="CONFIRMADA" className="x" />);
    expect(screen.getByText('Confirmada')).toHaveClass('x');
    expect(container.querySelector('.animate-pulsar')).toBeNull();
  });
});
