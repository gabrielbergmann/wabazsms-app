import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PainelFlutuante } from './painel-flutuante';

describe('PainelFlutuante', () => {
  it('abre e fecha pelo gatilho, com título e ações', async () => {
    render(
      <PainelFlutuante
        titulo="Notificações"
        gatilho={<button type="button">Sino</button>}
        acoes={<button type="button">Marcar como lidas</button>}
      >
        <p>Lista</p>
      </PainelFlutuante>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Sino' }));
    const painel = await screen.findByRole('dialog', { name: 'Notificações' });
    expect(painel).toHaveTextContent('Lista');
    expect(screen.getByRole('button', { name: 'Marcar como lidas' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('pode ser controlado', async () => {
    const aoMudarAberto = vi.fn();
    render(
      <PainelFlutuante
        titulo="Filtros"
        aberto
        aoMudarAberto={aoMudarAberto}
        gatilho={<button type="button">F</button>}
      >
        <p>Conteúdo</p>
      </PainelFlutuante>,
    );
    expect(await screen.findByText('Conteúdo')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(aoMudarAberto).toHaveBeenCalledWith(false);
  });

  it('mostra o rodapé quando informado', async () => {
    render(
      <PainelFlutuante
        titulo="Avisos"
        aberto
        gatilho={<button type="button">A</button>}
        rodape={<a href="/x">Ver todas</a>}
      >
        <p>Lista</p>
      </PainelFlutuante>,
    );
    expect(await screen.findByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/x');
  });
});
