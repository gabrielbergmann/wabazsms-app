import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderizar } from '@/testes/renderizar';
import { LayoutConta } from './layout-conta';

function montar(caminho: string) {
  return renderizar(null, {
    caminho,
    rotasExtras: [
      {
        path: '/conta',
        element: <LayoutConta />,
        children: [
          { index: true, element: <p>Conteúdo dados</p> },
          { path: 'seguranca', element: <p>Conteúdo segurança</p> },
          { path: 'sessoes', element: <p>Conteúdo sessões</p> },
        ],
      },
    ],
  });
}

describe('LayoutConta', () => {
  it('a aba ativa vem do caminho e trocar de aba navega', async () => {
    const { usuario, roteador } = montar('/conta/seguranca');
    expect(screen.getByRole('heading', { level: 1, name: 'Minha conta' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Segurança' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Conteúdo segurança')).toBeInTheDocument();
    await usuario.click(screen.getByRole('tab', { name: 'Sessões' }));
    expect(roteador.state.location.pathname).toBe('/conta/sessoes');
    expect(await screen.findByText('Conteúdo sessões')).toBeInTheDocument();
    await usuario.click(screen.getByRole('tab', { name: 'Dados' }));
    expect(roteador.state.location.pathname).toBe('/conta');
    expect(await screen.findByText('Conteúdo dados')).toBeInTheDocument();
  });
});
