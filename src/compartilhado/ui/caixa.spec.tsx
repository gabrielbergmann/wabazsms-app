import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Caixa } from './caixa';

describe('Caixa', () => {
  it('marca e desmarca pelo rótulo', async () => {
    const aoMudar = vi.fn();
    render(
      <Caixa
        marcado={false}
        aoMudar={aoMudar}
        rotulo="Aceito os termos"
        descricao="Obrigatório."
      />,
    );
    await userEvent.click(screen.getByText('Aceito os termos'));
    expect(aoMudar).toHaveBeenCalledWith(true);
    expect(screen.getByRole('checkbox', { name: 'Aceito os termos' })).toHaveAccessibleDescription(
      'Obrigatório.',
    );
  });
});
