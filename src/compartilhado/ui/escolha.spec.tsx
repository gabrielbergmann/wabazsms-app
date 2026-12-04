import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Escolha, GrupoEscolha } from './escolha';

describe('Escolha', () => {
  it('funciona como grupo de rádio com legenda', async () => {
    const aoSelecionar = vi.fn();
    render(
      <GrupoEscolha legenda="Nível">
        <Escolha
          nome="nivel"
          valor="basico"
          selecionada
          aoSelecionar={aoSelecionar}
          titulo="Básico"
          icone={<svg />}
          adorno="R$ 9,00"
        />
        <Escolha
          nome="nivel"
          valor="intermediario"
          selecionada={false}
          aoSelecionar={aoSelecionar}
          titulo="Intermediário"
          descricao="Melhor taxa."
        />
        <Escolha
          nome="nivel"
          valor="avancado"
          selecionada={false}
          aoSelecionar={aoSelecionar}
          titulo="Avançado"
          desabilitada
        />
      </GrupoEscolha>,
    );
    expect(screen.getByRole('group', { name: 'Nível' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Básico/ })).toBeChecked();
    await userEvent.click(screen.getByText('Intermediário'));
    expect(aoSelecionar).toHaveBeenCalledWith('intermediario');
    expect(screen.getByRole('radio', { name: /Avançado/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Intermediário/ })).toHaveAccessibleDescription(
      'Melhor taxa.',
    );
  });

  it('pode esconder a legenda', () => {
    render(
      <GrupoEscolha legenda="Plano" ocultarLegenda>
        <span>itens</span>
      </GrupoEscolha>,
    );
    expect(screen.getByText('Plano').className).toContain('sr-only');
  });
});
