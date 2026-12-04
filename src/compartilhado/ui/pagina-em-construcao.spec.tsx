import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderizar } from '@/testes/renderizar';
import { carregarPaginaEmConstrucao } from './carregar-pagina-em-construcao';
import { PaginaEmConstrucao } from './pagina-em-construcao';

describe('PaginaEmConstrucao', () => {
  it('usa o título da rota', async () => {
    renderizar(<PaginaEmConstrucao />, { handle: { titulo: 'Carteira' } });
    expect(await screen.findByRole('heading', { level: 1, name: 'Carteira' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Em construção' })).toBeInTheDocument();
  });

  it('sem título na rota usa "Em construção"', async () => {
    renderizar(<PaginaEmConstrucao />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Em construção' }),
    ).toBeInTheDocument();
  });

  it('é carregada sob demanda', async () => {
    const modulo = await carregarPaginaEmConstrucao();
    expect(modulo.Component).toBe(PaginaEmConstrucao);
  });
});
