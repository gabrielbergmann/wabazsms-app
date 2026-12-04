import { Check } from 'lucide-react';
import { Fragment } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsStepper {
  etapas: readonly string[];
  /** Índice da etapa atual, começando em 0. */
  atual: number;
  rotulo?: string;
}

/** `.wiz`: etapas numeradas do assistente; a atual tem `aria-current="step"`. */
export function Stepper({ etapas, atual, rotulo = 'Etapas' }: PropsStepper) {
  return (
    <ol aria-label={rotulo} className="mb-7 flex items-center overflow-x-auto pb-0.5">
      {etapas.map((etapa, indice) => {
        const concluida = indice < atual;
        const ehAtual = indice === atual;
        return (
          <Fragment key={etapa}>
            {indice > 0 && (
              <li
                aria-hidden="true"
                className={cn(
                  'mx-2.5 h-px max-w-14 min-w-5 flex-1',
                  concluida || ehAtual ? 'bg-destaque' : 'bg-borda-forte',
                )}
              />
            )}
            <li
              aria-current={ehAtual ? 'step' : undefined}
              className={cn(
                'flex items-center gap-[9px] text-[13px] font-medium whitespace-nowrap text-texto-3',
                ehAtual && 'text-texto',
                concluida && 'text-texto-2',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-[22px] place-items-center rounded-full border border-borda-forte bg-superficie text-[11.5px]',
                  ehAtual && 'border-texto bg-texto text-texto-inverso',
                  concluida && 'border-destaque bg-destaque text-texto-inverso',
                )}
              >
                {concluida ? <Check size={12} /> : indice + 1}
              </span>
              {etapa}
              {concluida && <span className="sr-only">(concluída)</span>}
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
