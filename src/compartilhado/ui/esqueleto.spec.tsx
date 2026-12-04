import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Esqueleto } from './esqueleto';

describe('Esqueleto', () => {
  it('desenha as linhas pedidas e tem nome acessível', () => {
    render(<Esqueleto linhas={5} rotulo="Carregando pedidos…" />);
    const status = screen.getByRole('status', { name: 'Carregando pedidos…' });
    expect(status.querySelectorAll('.esqueleto')).toHaveLength(5);
  });
});
