import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { Esqueleto } from './esqueleto';
import { Paginacao, type PropsPaginacao } from './paginacao';

export type DirecaoOrdenacao = 'asc' | 'desc';

export interface ColunaTabela<Linha> {
  /** Identificador da coluna; é o campo enviado na ordenação. */
  id: string;
  titulo: ReactNode;
  celula: (linha: Linha) => ReactNode;
  ordenavel?: boolean;
  alinhamento?: 'esquerda' | 'direita';
  /** Esconde a coluna em telas de até 900 px. */
  ocultarNoCelular?: boolean;
}

export interface OrdenacaoTabela {
  campo?: string | undefined;
  direcao?: DirecaoOrdenacao | undefined;
  aoMudar: (campo: string, direcao: DirecaoOrdenacao) => void;
}

export interface PropsTabelaDados<Linha> {
  /** Nome da tabela para leitores de tela (vira `caption` oculta). */
  rotulo: string;
  colunas: readonly ColunaTabela<Linha>[];
  /** `undefined` enquanto não carregou. */
  linhas: readonly Linha[] | undefined;
  chaveLinha: (linha: Linha) => string;
  carregando?: boolean;
  /** Conteúdo quando a lista vem vazia (normalmente um EstadoVazio). */
  vazio?: ReactNode;
  aoClicarLinha?: (linha: Linha) => void;
  ordenacao?: OrdenacaoTabela;
  paginacao?: Omit<PropsPaginacao, 'className'>;
  /** Linhas mais baixas (densidade compacta do protótipo). */
  compacta?: boolean;
  /** Realça a linha (ex.: item vindo de uma notificação) e a marca com `aria-current`. */
  linhaDestacada?: (linha: Linha) => boolean;
}

function valorAriaSort(
  coluna: { id: string; ordenavel?: boolean },
  ordenacao: OrdenacaoTabela | undefined,
): 'ascending' | 'descending' | 'none' | undefined {
  if (coluna.ordenavel !== true || ordenacao === undefined) return undefined;
  if (ordenacao.campo !== coluna.id) return 'none';
  return ordenacao.direcao === 'desc' ? 'descending' : 'ascending';
}

/**
 * `.table` + `.pager`: a única tabela do app. Colunas declarativas; ordenação e página
 * normalmente vêm da URL (useFiltrosUrl) e os dados do hook gerado.
 */
export function TabelaDados<Linha>({
  rotulo,
  colunas,
  linhas,
  chaveLinha,
  carregando = false,
  vazio,
  aoClicarLinha,
  ordenacao,
  paginacao,
  compacta = false,
  linhaDestacada,
}: PropsTabelaDados<Linha>) {
  const semDados = linhas === undefined || linhas.length === 0;
  if (carregando && linhas === undefined) {
    return (
      <div className="p-[18px]">
        <Esqueleto linhas={5} rotulo={`Carregando ${rotulo.toLowerCase()}…`} />
      </div>
    );
  }
  if (semDados && !carregando) {
    return (
      <>{vazio ?? <p className="px-[18px] py-10 text-center text-texto-2">Nada por aqui.</p>}</>
    );
  }

  return (
    <div className={cn(compacta && 'compacta')}>
      {/* `relative`: texto `sr-only` (absoluto) num cabeçalho não vaza da rolagem e não alarga a página. */}
      <div className="relative overflow-x-auto" aria-busy={carregando || undefined}>
        <table className="w-full border-collapse">
          <caption className="sr-only">{rotulo}</caption>
          <thead>
            <tr>
              {colunas.map((coluna) => {
                const ordenada = ordenacao?.campo === coluna.id;
                const IconeOrdem = !ordenada
                  ? ArrowUpDown
                  : ordenacao.direcao === 'desc'
                    ? ArrowDown
                    : ArrowUp;
                return (
                  <th
                    key={coluna.id}
                    scope="col"
                    aria-sort={valorAriaSort(coluna, ordenacao)}
                    className={cn(
                      'border-b border-borda bg-fundo px-[18px] py-[9px] text-left text-[12.5px] font-medium whitespace-nowrap text-texto-3',
                      coluna.alinhamento === 'direita' && 'text-right',
                      coluna.ocultarNoCelular === true && 'max-[900px]:hidden',
                    )}
                  >
                    {coluna.ordenavel === true && ordenacao !== undefined ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-pequeno hover:text-texto"
                        onClick={() => {
                          ordenacao.aoMudar(
                            coluna.id,
                            ordenada && ordenacao.direcao === 'asc' ? 'desc' : 'asc',
                          );
                        }}
                      >
                        {coluna.titulo}
                        <IconeOrdem aria-hidden="true" size={12} />
                      </button>
                    ) : (
                      coluna.titulo
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {(linhas ?? []).map((linha) => {
              const destacada = linhaDestacada?.(linha) === true;
              return (
                <tr
                  key={chaveLinha(linha)}
                  aria-current={destacada ? 'true' : undefined}
                  {...(aoClicarLinha !== undefined && {
                    tabIndex: 0,
                    onClick: () => {
                      aoClicarLinha(linha);
                    },
                    onKeyDown: (evento) => {
                      if (evento.key === 'Enter') aoClicarLinha(linha);
                    },
                  })}
                  className={cn(
                    'transition-colors duration-100 hover:bg-linha-hover [&:last-child>td]:border-b-0',
                    aoClicarLinha !== undefined && 'cursor-pointer',
                    destacada && 'bg-info-suave hover:bg-info-suave',
                  )}
                >
                  {colunas.map((coluna) => (
                    <td
                      key={coluna.id}
                      className={cn(
                        'border-b border-borda px-[18px] py-(--espaco-linha) align-middle whitespace-nowrap',
                        coluna.alinhamento === 'direita' && 'num text-right',
                        coluna.ocultarNoCelular === true && 'max-[900px]:hidden',
                      )}
                    >
                      {coluna.celula(linha)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {paginacao !== undefined && <Paginacao {...paginacao} />}
    </div>
  );
}
