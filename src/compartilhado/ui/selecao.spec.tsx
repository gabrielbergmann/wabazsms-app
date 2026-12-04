import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AreaTexto } from './area-texto';
import { CampoFormulario } from './campo-formulario';
import { Selecao } from './selecao';

describe('Selecao', () => {
  it('Selecao e AreaTexto recebem a ligação do campo', async () => {
    render(
      <>
        <CampoFormulario rotulo="Perfil" erro="Escolha um perfil.">
          <Selecao
            textoVazio="Selecione"
            opcoes={[
              { valor: 'admin', rotulo: 'Admin' },
              { valor: 'operador', rotulo: 'Operador', desabilitada: true },
            ]}
          />
        </CampoFormulario>
        <CampoFormulario rotulo="Observação">
          <AreaTexto />
        </CampoFormulario>
      </>,
    );
    const selecao = screen.getByLabelText('Perfil');
    expect(selecao).toHaveAttribute('aria-invalid', 'true');
    await userEvent.selectOptions(selecao, 'admin');
    expect(selecao).toHaveValue('admin');
    expect(screen.getByRole('option', { name: 'Operador' })).toBeDisabled();
    expect(screen.getByLabelText('Observação').tagName).toBe('TEXTAREA');
  });
});
