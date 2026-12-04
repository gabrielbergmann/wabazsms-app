import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsPaginacao {
  /** Página atual, começando em 1. */
  pagina: number;
  tamanho: number;
  total: number;
  aoMudar: (pagina: number) => void;
  className?: string;
}

/** Números de página a mostrar: primeira, última e vizinhas da atual, com "…" no meio. */
export function paginasVisiveis(atual: number, totalPaginas: number): (number | '…')[] {
  const paginas = new Set([1, totalPaginas, atual - 1, atual, atual + 1]);
  const ordenadas = [...paginas].filter((p) => p >= 1 && p <= totalPaginas).sort((a, b) => a - b);
  const resultado: (number | '…')[] = [];
  for (const pagina of ordenadas) {
    const anterior = resultado.at(-1);
    if (typeof anterior === 'number' && pagina - anterior > 1) resultado.push('…');
    resultado.push(pagina);
  }
  return resultado;
}

/** `.pager`: "Mostrando 1–10 de 42" e navegação entre páginas. */
export function Paginacao({ pagina, tamanho, total, aoMudar, className }: PropsPaginacao) {
  const totalPaginas = Math.max(1, Math.ceil(total / tamanho));
  const inicio = total === 0 ? 0 : (pagina - 1) * tamanho + 1;
  const fim = Math.min(pagina * tamanho, total);
  const classeBotao =
    'grid h-7 min-w-7 place-items-center rounded-pequeno border border-transparent px-1 text-[13px] hover:bg-superficie-3 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <nav
      aria-label="Paginação"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-borda px-[18px] py-[11px] text-[13px] text-texto-2',
        className,
      )}
    >
      <p className="num">
        Mostrando {inicio}–{fim} de {total}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={classeBotao}
          aria-label="Página anterior"
          disabled={pagina <= 1}
          onClick={() => {
            aoMudar(pagina - 1);
          }}
        >
          <ChevronLeft aria-hidden="true" size={15} />
        </button>
        {paginasVisiveis(pagina, totalPaginas).map((item, indice) =>
          item === '…' ? (
            <span key={`reticencias-${String(indice)}`} aria-hidden="true" className="px-1">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={cn(
                classeBotao,
                'num',
                item === pagina && 'border-borda-forte bg-superficie font-semibold text-texto',
              )}
              aria-label={`Página ${String(item)}`}
              aria-current={item === pagina ? 'page' : undefined}
              onClick={() => {
                aoMudar(item);
              }}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className={classeBotao}
          aria-label="Próxima página"
          disabled={pagina >= totalPaginas}
          onClick={() => {
            aoMudar(pagina + 1);
          }}
        >
          <ChevronRight aria-hidden="true" size={15} />
        </button>
      </div>
    </nav>
  );
}
