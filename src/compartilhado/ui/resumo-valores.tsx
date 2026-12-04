import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface LinhaResumo {
  rotulo: ReactNode;
  valor: ReactNode;
}

export interface PropsResumoValores {
  linhas: readonly LinhaResumo[];
  /** Linha final em destaque (por exemplo "Total"). */
  total?: LinhaResumo;
  className?: string;
}

/** `.summary`: chave e valor com total, para confirmações de compra e recarga. */
export function ResumoValores({ linhas, total, className }: PropsResumoValores) {
  const todas = total === undefined ? linhas : [...linhas, total];
  return (
    <dl
      className={cn('m-0 rounded-cartao border border-borda bg-superficie-2 px-4 py-1', className)}
    >
      {todas.map((linha, indice) => {
        const ehTotal = total !== undefined && indice === todas.length - 1;
        return (
          <div
            key={indice}
            className={cn(
              'flex items-center justify-between gap-3 border-b border-dashed border-borda-forte py-2.5 text-[13.5px] last:border-b-0',
              ehTotal && 'text-[15px] font-[620]',
            )}
          >
            <dt className={cn(!ehTotal && 'text-texto-2')}>{linha.rotulo}</dt>
            <dd className="num m-0 text-right">{linha.valor}</dd>
          </div>
        );
      })}
    </dl>
  );
}
