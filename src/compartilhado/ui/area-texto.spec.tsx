import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AreaTexto } from './area-texto';

describe('AreaTexto', () => {
  it('renderiza um textarea com 3 linhas por padrão', () => {
    render(<AreaTexto aria-label="Observação" />);
    expect(screen.getByRole('textbox', { name: 'Observação' })).toHaveAttribute('rows', '3');
  });
});
