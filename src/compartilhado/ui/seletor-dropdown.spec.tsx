import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { SeletorDropdown } from './seletor-dropdown';

const OPCOES = [
  { valor: 'aguardando', rotulo: 'Aguardando código' },
  { valor: 'recebido', rotulo: 'Código recebido' },
  { valor: 'expirado', rotulo: 'Expirado' },
];

function Unico() {
  const [valor, definirValor] = useState('');
  return (
    <SeletorDropdown
      rotulo="Status"
      opcoes={OPCOES}
      valor={valor}
      aoMudar={definirValor}
      tamanho="md"
    />
  );
}

function Multiplo() {
  const [valor, definirValor] = useState<string[]>([]);
  return (
    <SeletorDropdown
      multiplo
      comBusca
      rotulo="Status"
      opcoes={OPCOES}
      valor={valor}
      aoMudar={definirValor}
    />
  );
}

describe('SeletorDropdown', () => {
  it('seleção única com opção "Todos"', async () => {
    const usuario = userEvent.setup();
    render(<Unico />);
    const gatilho = screen.getByRole('button', { name: 'Status: Todos' });
    await usuario.click(gatilho);
    expect(await screen.findByRole('group', { name: 'Status' })).toBeInTheDocument();
    await usuario.click(screen.getByRole('radio', { name: 'Expirado' }));
    expect(screen.getByRole('button', { name: 'Status: Expirado' })).toBeInTheDocument();
    await usuario.click(screen.getByRole('radio', { name: 'Todos' }));
    expect(screen.getByRole('button', { name: 'Status: Todos' })).toBeInTheDocument();
  });

  it('seleção múltipla com busca sem acento e limpar', async () => {
    const usuario = userEvent.setup();
    render(<Multiplo />);
    await usuario.click(screen.getByRole('button', { name: 'Status: Todos' }));
    await usuario.click(await screen.findByRole('checkbox', { name: 'Expirado' }));
    await usuario.click(screen.getByRole('checkbox', { name: 'Código recebido' }));
    expect(screen.getByRole('button', { name: 'Status: 2 selecionados' })).toBeInTheDocument();
    await usuario.click(screen.getByRole('checkbox', { name: 'Expirado' }));
    expect(screen.getByRole('button', { name: 'Status: Código recebido' })).toBeInTheDocument();
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar em Status' }), 'codigo');
    expect(screen.queryByRole('checkbox', { name: 'Expirado' })).toBeNull();
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar em Status' }), 'xyz');
    expect(screen.getByText('Nada encontrado.')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Limpar seleção' }));
    expect(screen.getByRole('button', { name: 'Status: Todos' })).toBeInTheDocument();
    await usuario.keyboard('{Escape}');
    await usuario.click(screen.getByRole('button', { name: 'Status: Todos' }));
    expect(await screen.findByRole('searchbox', { name: 'Buscar em Status' })).toHaveValue('');
  });
});
