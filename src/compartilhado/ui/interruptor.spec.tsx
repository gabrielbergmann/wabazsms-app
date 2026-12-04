import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Interruptor } from './interruptor';

describe('Interruptor', () => {
  it('é um switch com rótulo e descrição e alterna', async () => {
    const aoMudar = vi.fn();
    render(
      <Interruptor
        marcado={false}
        aoMudar={aoMudar}
        rotulo="Avisar por e-mail"
        descricao="Quando o código chegar."
      />,
    );
    const chave = screen.getByRole('switch', { name: 'Avisar por e-mail' });
    expect(chave).toHaveAttribute('aria-checked', 'false');
    expect(chave).toHaveAccessibleDescription('Quando o código chegar.');
    await userEvent.click(chave);
    expect(aoMudar).toHaveBeenCalledWith(true);
  });

  it('pode esconder o rótulo e ficar desabilitado', () => {
    render(<Interruptor marcado aoMudar={vi.fn()} rotulo="Ativo" ocultarRotulo desabilitado />);
    const chave = screen.getByRole('switch', { name: 'Ativo' });
    expect(chave).toBeDisabled();
    expect(chave).toHaveAttribute('aria-checked', 'true');
  });
});
