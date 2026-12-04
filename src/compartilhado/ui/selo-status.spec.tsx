import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeloStatus } from './selo-status';

describe('SeloStatus', () => {
  it('neutro e sem ponto por padrão', () => {
    const { container } = render(<SeloStatus>Rascunho</SeloStatus>);
    expect(screen.getByText('Rascunho').className).toContain('bg-superficie-3');
    expect(container.querySelector('i')).toBeNull();
  });

  it('tom com ponto pulsante', () => {
    const { container } = render(
      <SeloStatus tom="alerta" pulsar>
        Aguardando código
      </SeloStatus>,
    );
    expect(screen.getByText('Aguardando código').className).toContain('text-alerta');
    expect(container.querySelector('i')?.getAttribute('class')).toContain('animate-pulsar');
  });
});
