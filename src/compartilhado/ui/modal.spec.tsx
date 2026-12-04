import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './modal';

function Exemplo({ bloquear = false }: { bloquear?: boolean }) {
  const [aberto, definirAberto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          definirAberto(true);
        }}
      >
        Abrir
      </button>
      <Modal
        aberto={aberto}
        aoMudarAberto={definirAberto}
        titulo="Convidar membro"
        descricao="A pessoa recebe um e-mail."
        bloquearFechamento={bloquear}
        tamanho="lg"
        rodape={<button type="button">Enviar</button>}
      >
        <input aria-label="E-mail" />
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('abre como diálogo nomeado pelo título e fecha com Esc', async () => {
    const usuario = userEvent.setup();
    render(<Exemplo />);
    await usuario.click(screen.getByRole('button', { name: 'Abrir' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Convidar membro' });
    expect(dialogo).toHaveAccessibleDescription('A pessoa recebe um e-mail.');
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument();
    await usuario.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('fecha pelo botão Fechar', async () => {
    const usuario = userEvent.setup();
    render(<Exemplo />);
    await usuario.click(screen.getByRole('button', { name: 'Abrir' }));
    await usuario.click(await screen.findByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('bloqueia o fechamento durante o envio', async () => {
    const usuario = userEvent.setup();
    render(<Exemplo bloquear />);
    await usuario.click(screen.getByRole('button', { name: 'Abrir' }));
    await screen.findByRole('dialog');
    expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
    await usuario.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('não renderiza fechado', () => {
    render(<Modal aberto={false} aoMudarAberto={vi.fn()} titulo="X" />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
