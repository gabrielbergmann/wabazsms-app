import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TabelaDados, type ColunaTabela } from './tabela-dados';

interface Linha {
  id: string;
  nome: string;
  valor: number;
}

const COLUNAS: ColunaTabela<Linha>[] = [
  { id: 'nome', titulo: 'Nome', celula: (l) => l.nome, ordenavel: true },
  {
    id: 'valor',
    titulo: 'Valor',
    celula: (l) => l.valor,
    alinhamento: 'direita',
    ocultarNoCelular: true,
  },
];
const LINHAS: Linha[] = [
  { id: '1', nome: 'Ana', valor: 10 },
  { id: '2', nome: 'Bruno', valor: 20 },
];

describe('TabelaDados', () => {
  it('renderiza cabeçalho, linhas e legenda acessível', () => {
    render(
      <TabelaDados
        rotulo="Pedidos"
        colunas={COLUNAS}
        linhas={LINHAS}
        chaveLinha={(l) => l.id}
        compacta
      />,
    );
    const tabela = screen.getByRole('table', { name: 'Pedidos' });
    expect(within(tabela).getAllByRole('row')).toHaveLength(3);
    expect(within(tabela).getByRole('columnheader', { name: 'Valor' })).toBeInTheDocument();
    expect(within(tabela).getByRole('cell', { name: 'Bruno' })).toBeInTheDocument();
  });

  it('mostra esqueleto carregando e vazio sem linhas', () => {
    const { rerender } = render(
      <TabelaDados
        rotulo="Pedidos"
        colunas={COLUNAS}
        linhas={undefined}
        chaveLinha={(l) => l.id}
        carregando
      />,
    );
    expect(screen.getByRole('status', { name: 'Carregando pedidos…' })).toBeInTheDocument();
    rerender(
      <TabelaDados rotulo="Pedidos" colunas={COLUNAS} linhas={[]} chaveLinha={(l) => l.id} />,
    );
    expect(screen.getByText('Nada por aqui.')).toBeInTheDocument();
    rerender(
      <TabelaDados
        rotulo="Pedidos"
        colunas={COLUNAS}
        linhas={[]}
        chaveLinha={(l) => l.id}
        vazio={<p>Sem pedidos</p>}
      />,
    );
    expect(screen.getByText('Sem pedidos')).toBeInTheDocument();
  });

  it('ordena pelo cabeçalho e informa aria-sort', async () => {
    const aoMudar = vi.fn();
    const { rerender } = render(
      <TabelaDados
        rotulo="Pedidos"
        colunas={COLUNAS}
        linhas={LINHAS}
        chaveLinha={(l) => l.id}
        ordenacao={{ aoMudar }}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Nome' })).toHaveAttribute('aria-sort', 'none');
    await userEvent.click(screen.getByRole('button', { name: 'Nome' }));
    expect(aoMudar).toHaveBeenLastCalledWith('nome', 'asc');
    rerender(
      <TabelaDados
        rotulo="Pedidos"
        colunas={COLUNAS}
        linhas={LINHAS}
        chaveLinha={(l) => l.id}
        ordenacao={{ campo: 'nome', direcao: 'asc', aoMudar }}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Nome' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Nome' }));
    expect(aoMudar).toHaveBeenLastCalledWith('nome', 'desc');
    rerender(
      <TabelaDados
        rotulo="Pedidos"
        colunas={COLUNAS}
        linhas={LINHAS}
        chaveLinha={(l) => l.id}
        ordenacao={{ campo: 'nome', direcao: 'desc', aoMudar }}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Nome' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  it('linha clicável por mouse e por Enter, e paginação', async () => {
    const aoClicarLinha = vi.fn();
    const aoMudarPagina = vi.fn();
    render(
      <TabelaDados
        rotulo="Pedidos"
        colunas={COLUNAS}
        linhas={LINHAS}
        chaveLinha={(l) => l.id}
        aoClicarLinha={aoClicarLinha}
        carregando
        paginacao={{ pagina: 1, tamanho: 2, total: 4, aoMudar: aoMudarPagina }}
      />,
    );
    await userEvent.click(screen.getByRole('cell', { name: 'Ana' }));
    expect(aoClicarLinha).toHaveBeenLastCalledWith(LINHAS[0]);
    screen.getByRole('cell', { name: 'Bruno' }).closest('tr')!.focus();
    await userEvent.keyboard('{Enter}');
    expect(aoClicarLinha).toHaveBeenLastCalledWith(LINHAS[1]);
    await userEvent.keyboard('a');
    expect(aoClicarLinha).toHaveBeenCalledTimes(2);
    await userEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
    expect(aoMudarPagina).toHaveBeenCalledWith(2);
  });

  it('realça a linha destacada com aria-current, sem mudar as outras', () => {
    render(
      <TabelaDados
        rotulo="Pedidos"
        colunas={COLUNAS}
        linhas={LINHAS}
        chaveLinha={(l) => l.id}
        linhaDestacada={(l) => l.id === LINHAS[1]!.id}
      />,
    );
    const destacada = screen.getByRole('cell', { name: 'Bruno' }).closest('tr')!;
    expect(destacada).toHaveAttribute('aria-current', 'true');
    expect(destacada).toHaveClass('bg-info-suave');
    expect(screen.getByRole('cell', { name: 'Ana' }).closest('tr')).not.toHaveAttribute(
      'aria-current',
    );
  });
});
