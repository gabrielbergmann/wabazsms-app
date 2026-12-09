import { screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { renderizar } from '@/testes/renderizar';
import { useDefinirTituloRota, useTituloRota } from './use-titulo-rota';

function Trilha() {
  return <p data-testid="trilha">{useTituloRota() ?? 'sem título'}</p>;
}

function PaginaComTitulo({ titulo }: { titulo: string | undefined }) {
  useDefinirTituloRota(titulo);
  return null;
}

function Exemplo() {
  const [titulo, definirTitulo] = useState<string | undefined>('Pedido Gold');
  const [montada, definirMontada] = useState(true);
  return (
    <>
      <Trilha />
      {montada && <PaginaComTitulo titulo={titulo} />}
      <button
        type="button"
        onClick={() => {
          definirTitulo(undefined);
        }}
      >
        Sem título
      </button>
      <button
        type="button"
        onClick={() => {
          definirTitulo('Pedido Silver');
        }}
      >
        Silver
      </button>
      <button
        type="button"
        onClick={() => {
          definirMontada(false);
        }}
      >
        Sair
      </button>
    </>
  );
}

describe('useTituloRota', () => {
  it('usa o título da rota quando a página não define um', () => {
    renderizar(<Trilha />, { handle: { titulo: 'Meus pedidos' } });
    expect(screen.getByTestId('trilha')).toHaveTextContent('Meus pedidos');
  });

  it('sem título na rota nem na página, devolve undefined', () => {
    renderizar(<Trilha />);
    expect(screen.getByTestId('trilha')).toHaveTextContent('sem título');
  });

  it('o título da página vence o da rota e some quando a página sai', async () => {
    const { usuario } = renderizar(<Exemplo />, { handle: { titulo: 'Detalhe do pedido' } });
    expect(screen.getByTestId('trilha')).toHaveTextContent('Pedido Gold');
    await usuario.click(screen.getByRole('button', { name: 'Silver' }));
    expect(screen.getByTestId('trilha')).toHaveTextContent('Pedido Silver');
    await usuario.click(screen.getByRole('button', { name: 'Sem título' }));
    expect(screen.getByTestId('trilha')).toHaveTextContent('Detalhe do pedido');
    await usuario.click(screen.getByRole('button', { name: 'Silver' }));
    await usuario.click(screen.getByRole('button', { name: 'Sair' }));
    expect(screen.getByTestId('trilha')).toHaveTextContent('Detalhe do pedido');
  });
});
