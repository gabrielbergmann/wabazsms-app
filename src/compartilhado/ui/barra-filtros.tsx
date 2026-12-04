import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface BuscaBarraFiltros {
  valor: string;
  aoMudar: (valor: string) => void;
  /** Nome do campo para leitores de tela. */
  rotulo: string;
  placeholder?: string;
}

export interface PropsBarraFiltros {
  busca?: BuscaBarraFiltros;
  /** Filtros (normalmente SeletorDropdown). */
  children?: ReactNode;
  /** Ações à direita (exportar, densidade...). */
  acoes?: ReactNode;
  className?: string;
}

/** `.toolbar`: busca, filtros e ações acima da tabela. */
export function BarraFiltros({ busca, children, acoes, className }: PropsBarraFiltros) {
  return (
    <div
      role="search"
      className={cn(
        'flex flex-wrap items-center gap-2.5 border-b border-borda px-[18px] py-3',
        className,
      )}
    >
      {busca !== undefined && (
        <div className="relative min-w-[200px] flex-1 sm:max-w-[320px]">
          <Search
            aria-hidden="true"
            size={15}
            className="pointer-events-none absolute top-1/2 left-[11px] -translate-y-1/2 text-texto-3"
          />
          <input
            type="search"
            aria-label={busca.rotulo}
            value={busca.valor}
            placeholder={busca.placeholder ?? 'Buscar…'}
            onChange={(evento) => {
              busca.aoMudar(evento.target.value);
            }}
            className="h-(--altura-campo-sm) w-full rounded-padrao border border-borda-forte bg-superficie pr-3 pl-[33px] text-[13px] outline-none placeholder:text-texto-3 focus:border-destaque focus:shadow-foco-campo"
          />
        </div>
      )}
      {children}
      {acoes !== undefined && <div className="ml-auto flex items-center gap-2">{acoes}</div>}
    </div>
  );
}
