import { Check, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export type EstadoEtapaTempo = 'concluida' | 'atual' | 'pendente' | 'falha';

export interface ItemLinhaDoTempo {
  id: string;
  titulo: ReactNode;
  descricao?: ReactNode;
  /** Horário já formatado (formatarHora / formatarDataHora). */
  horario?: ReactNode;
  estado: EstadoEtapaTempo;
  /** Ícone da etapa pendente ou atual (concluída mostra ✓ e falha mostra ×). */
  icone?: ReactNode;
}

const textoEstado = {
  concluida: 'concluída',
  atual: 'em andamento',
  pendente: 'pendente',
  falha: 'com falha',
} as const satisfies Record<EstadoEtapaTempo, string>;

export interface PropsLinhaDoTempo {
  itens: readonly ItemLinhaDoTempo[];
  rotulo?: string;
}

/** `.tl`: etapas do pedido com horário (RF-PED-11). */
export function LinhaDoTempo({ itens, rotulo = 'Andamento' }: PropsLinhaDoTempo) {
  return (
    <ol aria-label={rotulo} className="m-0 list-none p-0">
      {itens.map((item, indice) => {
        const ultima = indice === itens.length - 1;
        return (
          <li
            key={item.id}
            aria-current={item.estado === 'atual' ? 'step' : undefined}
            className={cn('relative grid grid-cols-[24px_1fr_auto] gap-x-3', !ultima && 'pb-5')}
          >
            {!ultima && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-6 bottom-0 left-[11.5px] w-px',
                  item.estado === 'concluida' ? 'bg-destaque' : 'bg-borda-forte',
                )}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                'z-[1] grid size-6 place-items-center rounded-full border border-borda-forte bg-superficie text-texto-3 [&_svg]:size-3',
                item.estado === 'concluida' && 'border-destaque bg-destaque text-texto-inverso',
                item.estado === 'atual' && 'border-texto text-texto shadow-etapa-atual',
                item.estado === 'falha' && 'border-perigo bg-perigo text-texto-inverso',
              )}
            >
              {item.estado === 'concluida' ? (
                <Check />
              ) : item.estado === 'falha' ? (
                <X />
              ) : (
                item.icone
              )}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  'text-sm font-[550]',
                  item.estado === 'pendente' && 'font-medium text-texto-3',
                )}
              >
                {item.titulo}
                <span className="sr-only"> ({textoEstado[item.estado]})</span>
              </p>
              {item.descricao !== undefined && (
                <p className="text-[13px] text-texto-3">{item.descricao}</p>
              )}
            </div>
            <span className="num pt-[3px] text-[12.5px] text-texto-3">{item.horario}</span>
          </li>
        );
      })}
    </ol>
  );
}
