import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PaginaErro } from './pagina-erro';

function montar(erro: unknown) {
  const roteador = createMemoryRouter([
    {
      path: '/',
      loader: () => {
        throw erro;
      },
      Component: () => null,
      ErrorBoundary: PaginaErro,
    },
  ]);
  render(<RouterProvider router={roteador} />);
}

describe('PaginaErro', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('erro qualquer mostra a mensagem padrão, sem detalhes técnicos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    montar(new Error('TypeError: x is undefined'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Algo deu errado do nosso lado. Tente de novo em instantes.',
    );
    expect(screen.queryByText(/TypeError/)).toBeNull();
  });

  it('404 do roteador e botão de tentar de novo', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', {
      reload,
      origin: window.location.origin,
      href: window.location.href,
    });
    montar(new Response('', { status: 404 }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Página não encontrada.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(reload).toHaveBeenCalled();
  });
});
