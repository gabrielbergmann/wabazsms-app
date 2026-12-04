import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { renderizar } from '@/testes/renderizar';
import { listaDaUrl, useFiltrosUrl } from './use-filtros-url';

const esquema = z.object({
  busca: z.string().catch(''),
  status: listaDaUrl().catch([]),
  pagina: z.coerce.number().int().min(1).catch(1),
});

function Exemplo() {
  const [filtros, definirFiltros] = useFiltrosUrl(esquema);
  return (
    <div>
      <p data-testid="filtros">{JSON.stringify(filtros)}</p>
      <button
        type="button"
        onClick={() => {
          definirFiltros({ busca: 'ana' });
        }}
      >
        Buscar
      </button>
      <button
        type="button"
        onClick={() => {
          definirFiltros({ status: ['a', 'b'] });
        }}
      >
        Status
      </button>
      <button
        type="button"
        onClick={() => {
          definirFiltros({ pagina: 3 });
        }}
      >
        Página 3
      </button>
      <button
        type="button"
        onClick={() => {
          definirFiltros({ busca: '', status: [] });
        }}
      >
        Limpar
      </button>
    </div>
  );
}

describe('useFiltrosUrl', () => {
  it('lê a URL com o esquema e troca URL inválida pelo padrão', async () => {
    const { roteador } = renderizar(<Exemplo />, { caminho: '/pedidos?pagina=abc&status=x' });
    expect(await screen.findByTestId('filtros')).toHaveTextContent(
      '{"busca":"","status":["x"],"pagina":1}',
    );
    expect(roteador.state.location.search).toBe('?pagina=abc&status=x');
  });

  it('grava na URL, volta à página 1 ao filtrar e omite valores padrão', async () => {
    const { usuario, roteador } = renderizar(<Exemplo />, { caminho: '/pedidos?pagina=2' });
    await usuario.click(await screen.findByRole('button', { name: 'Buscar' }));
    expect(roteador.state.location.search).toBe('?busca=ana');
    await usuario.click(screen.getByRole('button', { name: 'Status' }));
    expect(roteador.state.location.search).toBe('?busca=ana&status=a&status=b');
    expect(screen.getByTestId('filtros')).toHaveTextContent('"status":["a","b"]');
    await usuario.click(screen.getByRole('button', { name: 'Página 3' }));
    expect(roteador.state.location.search).toBe('?busca=ana&status=a&status=b&pagina=3');
    await usuario.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(roteador.state.location.search).toBe('');
  });
});
