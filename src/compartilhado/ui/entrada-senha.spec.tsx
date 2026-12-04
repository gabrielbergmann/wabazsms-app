import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CampoFormulario } from './campo-formulario';
import { EntradaSenha } from './entrada-senha';

describe('EntradaSenha', () => {
  it('EntradaSenha mostra e oculta a senha', async () => {
    render(
      <CampoFormulario rotulo="Senha">
        <EntradaSenha />
      </CampoFormulario>,
    );
    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(campo).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(campo).toHaveAttribute('type', 'password');
  });
});
