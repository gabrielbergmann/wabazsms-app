import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Carregando } from './carregando';

describe('Carregando', () => {
  it('anuncia o carregamento sem mostrar texto por padrão', () => {
    render(<Carregando />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
    expect(screen.getByText('Carregando…').className).toContain('sr-only');
  });

  it('pode mostrar o rótulo', () => {
    render(<Carregando rotulo="Buscando pedidos…" mostrarRotulo />);
    expect(screen.getByText('Buscando pedidos…').className).not.toContain('sr-only');
  });
});
