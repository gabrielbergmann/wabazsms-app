import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { CampoFormulario } from './campo-formulario';
import { EntradaDocumento } from './entrada-documento';

describe('EntradaDocumento', () => {
  it('EntradaDocumento aplica a máscara de CPF', async () => {
    function Exemplo() {
      const [valor, definirValor] = useState('');
      return (
        <CampoFormulario rotulo="Documento">
          <EntradaDocumento valor={valor} aoMudar={definirValor} />
        </CampoFormulario>
      );
    }
    render(<Exemplo />);
    await userEvent.type(screen.getByLabelText('Documento'), '52998224725');
    expect(screen.getByLabelText('Documento')).toHaveValue('529.982.247-25');
  });
});
