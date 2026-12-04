import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BarraFiltros } from './barra-filtros';

describe('BarraFiltros', () => {
  it('busca, filtros e ações dentro de uma região de busca', async () => {
    const aoMudar = vi.fn();
    render(
      <BarraFiltros
        busca={{ valor: '', aoMudar, rotulo: 'Buscar pedidos' }}
        acoes={<button type="button">Exportar</button>}
      >
        <span>Filtro</span>
      </BarraFiltros>,
    );
    expect(screen.getByRole('search')).toHaveTextContent('Filtro');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar pedidos' }), 'a');
    expect(aoMudar).toHaveBeenCalledWith('a');
    expect(screen.getByRole('button', { name: 'Exportar' })).toBeInTheDocument();
  });

  it('sem busca', () => {
    render(<BarraFiltros>Só filtros</BarraFiltros>);
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
});
