import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeloStatusLanding } from './selo-status-landing';

describe('SeloStatusLanding', () => {
  it('mostra o rótulo do status; só a publicada tem ponto (spec 007, RF02)', () => {
    const { container, rerender } = render(<SeloStatusLanding status="PUBLICADA" />);
    expect(screen.getByText('Publicada')).toBeInTheDocument();
    expect(container.querySelector('i')).not.toBeNull();
    rerender(<SeloStatusLanding status="VENCIDA" className="extra" />);
    expect(screen.getByText('Vencida')).toHaveClass('extra');
    expect(container.querySelector('i')).toBeNull();
  });
});
