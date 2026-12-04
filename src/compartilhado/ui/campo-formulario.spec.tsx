import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CampoFormulario } from './campo-formulario';
import { Entrada } from './entrada';

describe('CampoFormulario', () => {
  it('liga rótulo, dica e erro ao controle', () => {
    render(
      <CampoFormulario
        rotulo="E-mail"
        dica="Usamos para avisos."
        erro="Informe um e-mail válido."
        obrigatorio
      >
        <Entrada type="email" />
      </CampoFormulario>,
    );
    const campo = screen.getByLabelText(/E-mail/);
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAttribute('aria-required', 'true');
    expect(campo).toHaveAccessibleDescription('Usamos para avisos. Informe um e-mail válido.');
  });

  it('sem dica nem erro não descreve o controle', () => {
    render(
      <CampoFormulario rotulo="Nome" acaoRotulo={<a href="/ajuda">Ajuda</a>}>
        <Entrada />
      </CampoFormulario>,
    );
    const campo = screen.getByLabelText('Nome');
    expect(campo).not.toHaveAttribute('aria-describedby');
    expect(campo).not.toHaveAttribute('aria-invalid');
    expect(screen.getByRole('link', { name: 'Ajuda' })).toBeInTheDocument();
  });
});
