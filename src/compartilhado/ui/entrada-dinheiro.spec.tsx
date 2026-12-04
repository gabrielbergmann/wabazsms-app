import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { CampoFormulario } from './campo-formulario';
import { EntradaDinheiro } from './entrada-dinheiro';

describe('EntradaDinheiro', () => {
  it('EntradaDinheiro devolve centavos inteiros', async () => {
    const valores: (number | null)[] = [];
    function Exemplo() {
      const [centavos, definirCentavos] = useState<number | null>(null);
      return (
        <CampoFormulario rotulo="Valor">
          <EntradaDinheiro
            valorCentavos={centavos}
            aoMudar={(novo) => {
              valores.push(novo);
              definirCentavos(novo);
            }}
          />
        </CampoFormulario>
      );
    }
    render(<Exemplo />);
    await userEvent.type(screen.getByLabelText('Valor'), '15000');
    expect(screen.getByLabelText('Valor')).toHaveValue('150,00');
    expect(valores.at(-1)).toBe(15000);
    await userEvent.clear(screen.getByLabelText('Valor'));
    expect(valores.at(-1)).toBeNull();
  });
});
